// ===== SUPABASE =====
const SUPABASE_URL = 'https://kcvymszaxhsgavktnhiz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtjdnltc3pheGhzZ2F2a3RuaGl6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NDYxODIsImV4cCI6MjA4ODMyMjE4Mn0.WB0_mlWVg7cohDefxmEfk-UQ0_1oqdqj0aCBx-rna9o';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let _saving = false;

// ===== AUTH =====
const AUTH_USERS = ['emil', 'mimo', 'yasser'];
const AUTH_CODE = '102030';

function checkAuth() {
    const session = sessionStorage.getItem('cafekoz_auth');
    if (session) {
        const user = JSON.parse(session);
        if (AUTH_USERS.includes(user.name) && user.code === AUTH_CODE) {
            showDashboard(user.name);
            return true;
        }
    }
    showLogin();
    return false;
}

function attemptLogin() {
    const user = document.getElementById('loginUser').value;
    const code = document.getElementById('loginCode').value;
    const errEl = document.getElementById('loginError');

    if (!user) { errEl.textContent = 'Please select your name.'; return; }
    if (code !== AUTH_CODE) { errEl.textContent = 'Incorrect access code.'; document.getElementById('loginCode').value = ''; return; }

    sessionStorage.setItem('cafekoz_auth', JSON.stringify({ name: user, code: code }));
    showDashboard(user);
}

function showDashboard(username) {
    document.getElementById('loginOverlay').classList.add('hidden');
    const displayName = username.charAt(0).toUpperCase() + username.slice(1);
    const initials = displayName.charAt(0).toUpperCase();
    document.getElementById('userBadge').style.display = 'flex';
    document.getElementById('userAvatarSm').textContent = initials;
    document.getElementById('userDisplayName').textContent = displayName;
}

function showLogin() {
    document.getElementById('loginOverlay').classList.remove('hidden');
    document.getElementById('userBadge').style.display = 'none';
}

function logout() {
    sessionStorage.removeItem('cafekoz_auth');
    showLogin();
    document.getElementById('loginUser').value = '';
    document.getElementById('loginCode').value = '';
    document.getElementById('loginError').textContent = '';
}

// ===== STATE =====
let state = {
    tasks: [],
    team: [],
    expenses: [],
    timeline: [],
    vendors: [],
    checklist: {},
    customShoppingItems: [],
    shoppingBought: {},
    selectedTheme: null,
    totalBudget: 2000,
    nextId: 1,
    drinks: null // will hold editable drinks
};

const EVENT_DATE = new Date('2026-06-26T00:00:00');
const CATEGORIES = ['Security','Music & Entertainment','Cleaning','Catering & Drinks','Decoration','Logistics','Marketing & Invites','Permits & Legal','Tech & Equipment','Staff','Other'];

// Default German drinks (used as template, actual data lives in state.drinks)
const DEFAULT_DRINKS = {
    alcoholic: [
        { name: 'Bier (0.5L)', detail: 'Pilsner / Helles — Kiste 20x0.5L', pricePerUnit: 1.10, pfand: 0.08, unit: 'Flaschen', perPersonPerHour: 0.6, icon: '\uD83C\uDF7A' },
        { name: 'Wein (0.75L)', detail: 'Deutscher Wei\u00DFwein / Rotwein', pricePerUnit: 4.50, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.08, icon: '\uD83C\uDF77' },
        { name: 'Sekt (0.75L)', detail: 'Deutscher Sekt \u2014 Empfang', pricePerUnit: 4.00, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.03, icon: '\uD83E\uDD42' },
        { name: 'Vodka (0.7L)', detail: 'z.B. Absolut, Gorbatschow', pricePerUnit: 10.99, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.015, icon: '\uD83E\uDD43' },
        { name: 'J\u00E4germeister (0.7L)', detail: 'Shots \u2014 Kr\u00E4uterlik\u00F6r', pricePerUnit: 13.99, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.012, icon: '\uD83E\uDD43' },
        { name: 'Rum (0.7L)', detail: 'z.B. Havana Club, Bacardi', pricePerUnit: 12.99, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.01, icon: '\uD83E\uDD43' },
        { name: 'Gin (0.7L)', detail: 'z.B. Bombay, Tanqueray', pricePerUnit: 15.99, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.008, icon: '\uD83C\uDF78' },
        { name: 'Whiskey (0.7L)', detail: 'z.B. Jack Daniels, Jim Beam', pricePerUnit: 17.99, pfand: 0, unit: 'Flaschen', perPersonPerHour: 0.006, icon: '\uD83E\uDD43' }
    ],
    nonAlcoholic: [
        { name: 'Wasser (1.5L)', detail: 'Still & Medium', pricePerUnit: 0.50, pfand: 0.25, unit: 'Flaschen', perPersonPerHour: 0.2, icon: '\uD83D\uDCA7' },
        { name: 'Cola / Fanta / Sprite (1L)', detail: 'Softdrinks \u2014 Mixer', pricePerUnit: 1.10, pfand: 0.25, unit: 'Flaschen', perPersonPerHour: 0.15, icon: '\uD83E\uDD64' },
        { name: 'Orangensaft (1L)', detail: 'Direktsaft', pricePerUnit: 1.80, pfand: 0.25, unit: 'Liter', perPersonPerHour: 0.06, icon: '\uD83E\uDDC3' },
        { name: 'Red Bull (0.25L)', detail: 'Energy Drink \u2014 Mixer', pricePerUnit: 1.30, pfand: 0.25, unit: 'Dosen', perPersonPerHour: 0.04, icon: '\u26A1' },
        { name: 'Tonic Water (1L)', detail: 'Thomas Henry / Schweppes', pricePerUnit: 1.50, pfand: 0.15, unit: 'Flaschen', perPersonPerHour: 0.03, icon: '\uD83E\uDEE7' },
        { name: 'Eis / Eisw\u00FCrfel (kg)', detail: 'Crushed Ice / W\u00FCrfel', pricePerUnit: 2.50, pfand: 0, unit: 'kg', perPersonPerHour: 0.05, icon: '\uD83E\uDDCA' }
    ]
};

const PROFILE_MULT = { light: 0.6, moderate: 1.0, heavy: 1.5 };

// Party theme proposals
const THEMES = [
    {
        id: 'anti-capitalism',
        name: 'Kapitalismuskritik Party',
        tagline: '"Eat the Rich, Drink the Beer"',
        colors: ['#DC2626','#1a1a1a'],
        banner: '\u270A\uD83C\uDF39',
        bannerBg: 'linear-gradient(135deg, #1a1a1a 0%, #DC2626 100%)',
        desc: 'A politically charged night celebrating solidarity, redistribution, and good vibes. Think protest-poster aesthetics meets house party. Red and black everywhere, zines on tables, and a pay-what-you-can bar option.',
        ideas: [
            'Red & black color scheme \u2014 tablecloths, balloons, streamers',
            'DIY protest poster station with markers & cardboard',
            'Zine table with local leftist publications',
            '"Pay what you can" bar or sliding-scale pricing',
            'Playlist: punk, anti-folk, hip-hop with political lyrics',
            'Screen showing documentary clips or political satire',
            'Sticker exchange wall',
            '"Redistribute the Shots" \u2014 communal shot tray every hour'
        ]
    },
    {
        id: 'uni-semesterende',
        name: 'Semesterende / Klausurenfreiheit',
        tagline: '"No More Exams, Only Drinks"',
        colors: ['#2563EB','#F59E0B'],
        banner: '\uD83C\uDF93\uD83C\uDF89',
        bannerBg: 'linear-gradient(135deg, #2563EB 0%, #60A5FA 100%)',
        desc: 'Celebrate the end of exams season. Turn the venue into a chaotic mix of lecture hall and party floor. Crumpled exam papers as confetti, whiteboard cocktail menus, and shots served in test tubes.',
        ideas: [
            'Whiteboard or chalkboard with the cocktail menu',
            'Fake exam papers as table decorations / confetti',
            'Test tube shots at the bar',
            'Beer pong tournament with bracket board',
            '"Worst Grade" storytelling contest',
            'Lecture-hall style seating in one corner (ironic)',
            'Playlist: pop, indie, throwback bangers from Ersti week',
            'Photo wall: "I survived [subject] WS 2025/26"'
        ]
    },
    {
        id: 'wg-party-deluxe',
        name: 'WG-Party Deluxe',
        tagline: '"Like your WG Kuche, but with budget"',
        colors: ['#16A34A','#FDE68A'],
        banner: '\uD83C\uDFE0\uD83C\uDF7B',
        bannerBg: 'linear-gradient(135deg, #16A34A 0%, #86EFAC 100%)',
        desc: 'The classic WG party but elevated. Fairy lights everywhere, mismatched furniture aesthetic, a communal Bowle, handwritten signs, and the mandatory 3am spaghetti. Nostalgic, cozy, wholesome chaos.',
        ideas: [
            'Fairy lights / Lichterketten everywhere',
            'Mismatched cups and plates (ask friends to bring some)',
            'Giant Bowle (punch bowl) as centerpiece',
            'Handwritten cardboard signs for everything',
            'Spotify queue open to everyone (risky but fun)',
            'Mandatory late-night spaghetti station at 2am',
            'Drinking games corner: Flunkyball outside, Kings inside',
            'Sofa corner with board games for chill zone'
        ]
    },
    {
        id: 'links-gruen',
        name: 'Gr\u00FCn & Gerecht',
        tagline: '"Party for the Planet"',
        colors: ['#15803D','#A3E635'],
        banner: '\uD83C\uDF3F\u2615',
        bannerBg: 'linear-gradient(135deg, #15803D 0%, #A3E635 100%)',
        desc: 'An eco-conscious party that walks the talk. Reusable cups only, locally sourced drinks, vegan snacks, and a carbon-offset donation jar. Decor from thrifted and recycled materials. Green politics meets green party.',
        ideas: [
            'Reusable Pfand cups (rent or buy, collect deposit)',
            'Strictly regional beers and organic wines',
            'Vegan finger food & snacks only',
            'Decoration from recycled / thrifted materials',
            'Donation jar for local environmental org',
            'Info table: local activism, Fridays for Future, etc.',
            'Bike parking bonus: free welcome drink for cyclists',
            'Playlist: chill electronic, world music, acoustic sets'
        ]
    },
    {
        id: 'retro-ost',
        name: 'Retro Ostblock',
        tagline: '"Ostalgie meets Techno"',
        colors: ['#78350F','#FCD34D'],
        banner: '\uD83D\uDEF0\uFE0F\uD83C\uDF7A',
        bannerBg: 'linear-gradient(135deg, #78350F 0%, #FCD34D 100%)',
        desc: 'A tongue-in-cheek throwback to DDR aesthetics. Soviet-era poster art, Club-Mate on tap, cheap Sternburg beer, and minimal techno all night. Ironic, retro, and unmistakably Berlin-coded.',
        ideas: [
            'Soviet-style propaganda posters (fun/ironic versions)',
            'Cheap beer only: Sternburg, Oettinger, Stra\u00DFenk\u00F6tter',
            'Club-Mate & Vodka as signature drink',
            'Minimal techno / dark electronic music all night',
            'Brutalist / industrial decoration (concrete look, exposed bulbs)',
            'FDJ-shirt dress code (optional, ironic)',
            'Wurst & Senf late-night snack station',
            'Polaroid photo corner with retro props'
        ]
    },
    {
        id: 'squat-kultur',
        name: 'Autonome Kulturnight',
        tagline: '"DIY or Die"',
        colors: ['#7C3AED','#1a1a1a'],
        banner: '\uD83C\uDFA4\u2699\uFE0F',
        bannerBg: 'linear-gradient(135deg, #7C3AED 0%, #1a1a1a 100%)',
        desc: 'Inspired by the autonomous cultural center scene. Mix of live music, spoken word, screen printing, and collective energy. Anti-commercial, pro-community. BYOB-friendly, awareness team present, everyones welcome.',
        ideas: [
            'Open mic / spoken word slot (30min early evening)',
            'Screen printing or stencil art station',
            'Awareness team with visible armbands',
            'Anti-discrimination policy posted at entrance',
            'BYOB welcome, bar sells at-cost',
            'Zine making corner with supplies',
            'Genre-mixing DJ: punk, dub, breakbeat, industrial',
            'Free water station clearly marked'
        ]
    }
];

const CHECKLIST_TEMPLATE = {
    'Venue & Permits': ['Confirm venue booking with Cafe Koz','Check venue capacity & fire safety limits','Obtain noise permit (L\u00E4rmgenehmigung) if needed','Check opening hours / curfew regulations','Arrange venue insurance','Get key / access arrangements confirmed'],
    'Security': ['Hire security staff (min. 1 per 50 guests)','Brief security on entry policy','Set up ID check at entrance','Prepare guest list for door','Designate emergency exits','Establish incident protocol','Arrange first aid kit'],
    'Music & Entertainment': ['Book DJ / live music act','Confirm DJ equipment requirements','Prepare playlist / set times','Sound check scheduled','Arrange lighting (disco lights, ambient)','Plan any special performances or activities'],
    'Drinks & Catering': ['Calculate drink quantities (use calculator)','Order alcoholic beverages','Order non-alcoholic beverages','Arrange ice delivery','Set up bar area','Hire bartenders','Order food / snacks','Check for dietary requirements','Arrange glasses, cups, napkins'],
    'Decoration & Setup': ['Plan decoration theme','Order decorations & supplies','Arrange table setup','Set up photo corner / booth','Arrange signage & directions','Test all electrical equipment'],
    'Logistics & Transport': ['Plan delivery schedule for supplies','Arrange parking for staff & guests','Set up coat check / storage area','Prepare smoking area outside','Arrange transport for equipment'],
    'Cleaning & Teardown': ['Book cleaning crew for after-party','Arrange garbage bags & recycling bins','Plan teardown schedule','Confirm venue return condition requirements','Arrange equipment pickup / return'],
    'Marketing & Guest Management': ['Create & send invitations','Set up RSVP tracking','Send reminder 1 week before','Prepare welcome / thank you cards','Plan social media coverage if needed']
};

// ===== INIT =====
async function init() {
    checkAuth();
    await loadState();
    setupNav();
    updateCountdown();
    setInterval(updateCountdown, 60000);
    populateCategoryFilter();
    renderAll();
    calculateDrinks();
    initChecklist();
    renderThemes();
    renderShoppingList();

    // Real-time sync: when another user saves, update locally
    sb.channel('app_state_changes')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'app_state', filter: 'id=eq.cafekoz' }, (payload) => {
            if (_saving) return; // ignore our own writes
            if (payload.new && payload.new.data && Object.keys(payload.new.data).length > 0) {
                state = { ...state, ...payload.new.data };
                document.getElementById('totalBudgetInput').value = state.totalBudget;
                renderAll();
                calculateDrinks();
                renderChecklist();
                renderShoppingList();
                renderThemes();
            }
        })
        .subscribe();
}

async function loadState() {
    // Try Supabase first
    try {
        const { data, error } = await sb
            .from('app_state')
            .select('data')
            .eq('id', 'cafekoz')
            .single();

        if (!error && data && data.data && Object.keys(data.data).length > 0) {
            state = { ...state, ...data.data };
        } else {
            // Fallback: migrate from localStorage if Supabase row is empty
            const saved = localStorage.getItem('cafekoz_party');
            if (saved) {
                const parsed = JSON.parse(saved);
                state = { ...state, ...parsed };
                await saveState(); // migrate up to Supabase
            }
        }
    } catch (e) {
        console.warn('Supabase load failed, using localStorage:', e);
        const saved = localStorage.getItem('cafekoz_party');
        if (saved) state = { ...state, ...JSON.parse(saved) };
    }

    document.getElementById('totalBudgetInput').value = state.totalBudget;

    // Initialize drinks if not saved yet
    if (!state.drinks) {
        state.drinks = JSON.parse(JSON.stringify(DEFAULT_DRINKS));
        state.drinks.alcoholic.forEach(d => { if (d.qtyOverride === undefined) d.qtyOverride = 0; if (d.pfand === undefined) d.pfand = 0; });
        state.drinks.nonAlcoholic.forEach(d => { if (d.qtyOverride === undefined) d.qtyOverride = 0; if (d.pfand === undefined) d.pfand = 0; });
        await saveState();
    }
    if (!state.customShoppingItems) state.customShoppingItems = [];
    if (!state.shoppingBought) state.shoppingBought = {};
}

async function saveState() {
    // Always keep localStorage as backup
    localStorage.setItem('cafekoz_party', JSON.stringify(state));

    // Write to Supabase
    _saving = true;
    try {
        const { error } = await sb
            .from('app_state')
            .update({ data: state, updated_at: new Date().toISOString() })
            .eq('id', 'cafekoz');
        if (error) console.error('Supabase save error:', error);
    } catch (e) {
        console.error('Supabase save failed:', e);
    }
    _saving = false;
}

// ===== NAVIGATION =====
function setupNav() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', e => {
            e.preventDefault();
            const section = item.dataset.section;
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
            document.getElementById('section-' + section).classList.add('active');
            document.getElementById('pageTitle').textContent = item.textContent.trim();
        });
    });
}

// ===== COUNTDOWN =====
function updateCountdown() {
    const now = new Date();
    const diff = EVENT_DATE - now;
    const days = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    document.getElementById('countdown').innerHTML = '<strong>' + days + '</strong>days until the party';
    document.getElementById('statDaysLeft').textContent = days;
}

// ===== MODALS =====
function closeModal(id) { document.getElementById(id).classList.remove('show'); }

function openTaskModal(taskId) {
    document.getElementById('taskEditId').value = taskId || '';
    document.getElementById('taskModalTitle').textContent = taskId ? 'Edit Task' : 'New Task';
    if (taskId) {
        const t = state.tasks.find(x => x.id === taskId);
        if (t) {
            document.getElementById('taskTitle').value = t.title;
            document.getElementById('taskCategory').value = t.category;
            document.getElementById('taskPriority').value = t.priority;
            document.getElementById('taskDeadline').value = t.deadline || '';
            document.getElementById('taskDescription').value = t.description || '';
            document.getElementById('taskStatus').value = t.status;
            refreshAssigneeDropdowns();
            document.getElementById('taskAssignee').value = t.assignee || '';
        }
    } else {
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskCategory').value = 'Security';
        document.getElementById('taskPriority').value = 'medium';
        document.getElementById('taskDeadline').value = '';
        document.getElementById('taskDescription').value = '';
        document.getElementById('taskStatus').value = 'todo';
        refreshAssigneeDropdowns();
    }
    document.getElementById('taskModal').classList.add('show');
}

function openTeamModal() { document.getElementById('memberName').value=''; document.getElementById('memberPhone').value=''; document.getElementById('memberEmail').value=''; document.getElementById('teamModal').classList.add('show'); }
function openBudgetModal() { document.getElementById('expenseDescription').value=''; document.getElementById('expenseAmount').value=''; document.getElementById('budgetModal').classList.add('show'); }
function openTimelineModal() { refreshAssigneeDropdowns(); document.getElementById('timelineTime').value=''; document.getElementById('timelineActivity').value=''; document.getElementById('timelineNotes').value=''; document.getElementById('timelineModal').classList.add('show'); }
function openVendorModal() { document.getElementById('vendorName').value=''; document.getElementById('vendorContact').value=''; document.getElementById('vendorCost').value=''; document.getElementById('vendorModal').classList.add('show'); }

function showQuickAdd() {
    document.getElementById('quickTaskTitle').value = '';
    refreshAssigneeDropdowns();
    document.getElementById('quickAddModal').classList.add('show');
    document.getElementById('quickTaskTitle').focus();
}

// ===== TASKS =====
function saveTask() {
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) return;
    const editId = document.getElementById('taskEditId').value;
    const taskData = { title, category: document.getElementById('taskCategory').value, priority: document.getElementById('taskPriority').value, assignee: document.getElementById('taskAssignee').value, deadline: document.getElementById('taskDeadline').value, description: document.getElementById('taskDescription').value.trim(), status: document.getElementById('taskStatus').value };
    if (editId) {
        const idx = state.tasks.findIndex(t => t.id === parseInt(editId));
        if (idx >= 0) state.tasks[idx] = { ...state.tasks[idx], ...taskData };
    } else {
        state.tasks.push({ id: state.nextId++, ...taskData, created: new Date().toISOString() });
    }
    saveState(); closeModal('taskModal'); renderAll();
}

function quickSaveTask() {
    const title = document.getElementById('quickTaskTitle').value.trim();
    if (!title) return;
    state.tasks.push({ id: state.nextId++, title, category: document.getElementById('quickTaskCategory').value, priority: 'medium', assignee: document.getElementById('quickTaskAssignee').value, deadline: '', description: '', status: 'todo', created: new Date().toISOString() });
    saveState(); closeModal('quickAddModal'); renderAll();
}

function deleteTask(id) { if (!confirm('Delete this task?')) return; state.tasks = state.tasks.filter(t => t.id !== id); saveState(); renderAll(); }

function cycleTaskStatus(id) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    const order = ['todo', 'in-progress', 'done'];
    t.status = order[(order.indexOf(t.status) + 1) % 3];
    saveState(); renderAll();
}

function getCategoryTag(cat) {
    const map = {'Security':'security','Music & Entertainment':'music','Cleaning':'cleaning','Catering & Drinks':'catering','Decoration':'decoration','Logistics':'logistics','Marketing & Invites':'marketing','Permits & Legal':'permits','Tech & Equipment':'tech','Staff':'staff','Other':'other'};
    return '<span class="task-tag tag-' + (map[cat]||'other') + '">' + escHtml(cat) + '</span>';
}

function renderTasks() {
    const fCat = document.getElementById('taskFilterCategory').value;
    const fStat = document.getElementById('taskFilterStatus').value;
    let tasks = state.tasks;
    if (fCat !== 'all') tasks = tasks.filter(t => t.category === fCat);
    if (fStat !== 'all') tasks = tasks.filter(t => t.status === fStat);
    const todo = tasks.filter(t => t.status === 'todo'), inProg = tasks.filter(t => t.status === 'in-progress'), done = tasks.filter(t => t.status === 'done');
    document.getElementById('countTodo').textContent = todo.length;
    document.getElementById('countInProgress').textContent = inProg.length;
    document.getElementById('countDone').textContent = done.length;
    const empty = '<p class="empty-state" style="padding:20px;font-size:12px;">No tasks</p>';
    document.getElementById('listTodo').innerHTML = todo.map(taskCardHtml).join('') || empty;
    document.getElementById('listInProgress').innerHTML = inProg.map(taskCardHtml).join('') || empty;
    document.getElementById('listDone').innerHTML = done.map(taskCardHtml).join('') || empty;
}

function taskCardHtml(t) {
    const assigneeName = t.assignee ? (state.team.find(m => m.id === parseInt(t.assignee))?.name || 'Unknown') : '';
    let deadlineStr = t.deadline ? '<div style="margin-top:6px;"><span style="font-size:10px;color:#888;">Due ' + new Date(t.deadline).toLocaleDateString('de-DE') + '</span></div>' : '';
    return '<div class="task-card" ondblclick="openTaskModal(' + t.id + ')"><div style="display:flex;justify-content:space-between;align-items:start;"><div class="task-card-title">' + escHtml(t.title) + '</div><div style="display:flex;gap:2px;"><button class="btn-ghost" onclick="event.stopPropagation();cycleTaskStatus(' + t.id + ')" title="Change status">&#x21bb;</button><button class="btn-ghost" onclick="event.stopPropagation();deleteTask(' + t.id + ')" title="Delete">&times;</button></div></div><div class="task-card-meta">' + getCategoryTag(t.category) + '<span class="priority-badge priority-' + t.priority + '">' + t.priority + '</span>' + (assigneeName ? '<span class="task-assignee">' + escHtml(assigneeName) + '</span>' : '') + '</div>' + deadlineStr + '</div>';
}

function populateCategoryFilter() {
    const sel = document.getElementById('taskFilterCategory');
    CATEGORIES.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; sel.appendChild(o); });
}

// ===== TEAM =====
function saveTeamMember() {
    const name = document.getElementById('memberName').value.trim();
    if (!name) return;
    state.team.push({ id: state.nextId++, name, role: document.getElementById('memberRole').value, phone: document.getElementById('memberPhone').value.trim(), email: document.getElementById('memberEmail').value.trim() });
    saveState(); closeModal('teamModal'); renderAll();
}

function deleteTeamMember(id) { if (!confirm('Remove?')) return; state.team = state.team.filter(m => m.id !== id); saveState(); renderAll(); }

function renderTeam() {
    const grid = document.getElementById('teamGrid');
    if (!state.team.length) { grid.innerHTML = '<p class="empty-state">No team members added yet</p>'; return; }
    grid.innerHTML = state.team.map(m => {
        const initials = m.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
        const tc = state.tasks.filter(t => t.assignee === String(m.id)).length;
        return '<div class="team-card"><div class="team-avatar">' + initials + '</div><div class="team-info"><div class="team-name">' + escHtml(m.name) + '</div><div class="team-role">' + escHtml(m.role) + '</div><div class="team-contact">' + (m.phone ? '<span>' + escHtml(m.phone) + '</span>' : '') + (m.email ? '<span>' + escHtml(m.email) + '</span>' : '') + '</div><span class="team-tasks-count">' + tc + ' task' + (tc !== 1 ? 's' : '') + '</span></div><div class="team-actions"><button class="btn-ghost" onclick="deleteTeamMember(' + m.id + ')">&times;</button></div></div>';
    }).join('');
}

function refreshAssigneeDropdowns() {
    ['taskAssignee','quickTaskAssignee','timelineResponsible'].forEach(id => {
        const sel = document.getElementById(id); if (!sel) return;
        const val = sel.value;
        sel.innerHTML = '<option value="">\u2014</option>';
        state.team.forEach(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name; sel.appendChild(o); });
        sel.value = val;
    });
}

// ===== DRINKS CALCULATOR (EDITABLE) =====
function getDrinkQty(d, guests, hours, mult) {
    if (d.qtyOverride && d.qtyOverride > 0) return d.qtyOverride;
    return Math.ceil(guests * hours * d.perPersonPerHour * mult);
}

function calculateDrinks() {
    const guests = parseInt(document.getElementById('drinkGuests').value) || 50;
    const hours = parseInt(document.getElementById('drinkHours').value) || 5;
    const profile = document.getElementById('drinkProfile').value;
    const mult = PROFILE_MULT[profile];

    document.getElementById('statGuests').textContent = guests;
    document.getElementById('detailGuests').textContent = guests;

    let totalAlc = 0, totalNonAlc = 0, totalPfand = 0;

    document.getElementById('alcoholList').innerHTML = state.drinks.alcoholic.map((d, i) => {
        const qty = getDrinkQty(d, guests, hours, mult);
        const cost = qty * d.pricePerUnit;
        const pfandCost = qty * (d.pfand || 0);
        totalAlc += cost;
        totalPfand += pfandCost;
        return drinkItemHtml(d, qty, cost, pfandCost, 'alcoholic', i);
    }).join('') || '<p class="empty-state">No alcoholic drinks</p>';

    document.getElementById('nonAlcoholList').innerHTML = state.drinks.nonAlcoholic.map((d, i) => {
        const qty = getDrinkQty(d, guests, hours, mult);
        const cost = qty * d.pricePerUnit;
        const pfandCost = qty * (d.pfand || 0);
        totalNonAlc += cost;
        totalPfand += pfandCost;
        return drinkItemHtml(d, qty, cost, pfandCost, 'nonAlcoholic', i);
    }).join('') || '<p class="empty-state">No non-alcoholic drinks</p>';

    const total = totalAlc + totalNonAlc;
    const perPerson = guests > 0 ? total / guests : 0;

    document.getElementById('drinksCostSummary').innerHTML =
        '<div class="cost-item"><div class="cost-item-value">\u20AC' + totalAlc.toFixed(0) + '</div><div class="cost-item-label">Alcoholic</div></div>' +
        '<div class="cost-item"><div class="cost-item-value">\u20AC' + totalNonAlc.toFixed(0) + '</div><div class="cost-item-label">Non-Alcoholic</div></div>' +
        '<div class="cost-item"><div class="cost-item-value">\u20AC' + totalPfand.toFixed(2) + '</div><div class="cost-item-label">Pfand (Deposit)</div></div>' +
        '<div class="cost-item" style="background:#1a1a1a;color:#fff;border-radius:10px;"><div class="cost-item-value">\u20AC' + (total + totalPfand).toFixed(0) + '</div><div class="cost-item-label" style="color:rgba(255,255,255,.7);">Total incl. Pfand (\u20AC' + perPerson.toFixed(2) + '/person)</div></div>';

    renderShoppingList();
}

function drinkItemHtml(d, qty, cost, pfandCost, type, idx) {
    const pfandStr = d.pfand > 0 ? '<div class="drink-pfand">+ \u20AC' + d.pfand.toFixed(2) + ' Pfand</div>' : '';
    return '<div class="drink-item">' +
        '<div class="drink-info"><div class="drink-name">' + d.icon + ' ' + escHtml(d.name) + '</div><div class="drink-detail">' + escHtml(d.detail) + ' \u2014 \u20AC' + d.pricePerUnit.toFixed(2) + '/unit</div>' + pfandStr + '</div>' +
        '<div class="drink-controls">' +
            '<input type="number" class="drink-qty-input" value="' + qty + '" min="0" onchange="overrideDrinkQty(\'' + type + '\',' + idx + ',this.value)">' +
            '<span class="drink-qty-unit">' + escHtml(d.unit) + '</span>' +
        '</div>' +
        '<div class="drink-cost">\u20AC' + cost.toFixed(2) + (pfandCost > 0 ? '<br><span style="font-size:10px;color:#E65100;">+\u20AC' + pfandCost.toFixed(2) + '</span>' : '') + '</div>' +
        '<div class="drink-actions">' +
            '<button class="btn-ghost" onclick="openEditDrink(\'' + type + '\',' + idx + ')" title="Edit">&#9998;</button>' +
            '<button class="btn-ghost" onclick="removeDrink(\'' + type + '\',' + idx + ')" title="Remove">&times;</button>' +
        '</div>' +
    '</div>';
}

function overrideDrinkQty(type, idx, val) {
    const q = parseInt(val) || 0;
    state.drinks[type][idx].qtyOverride = q;
    saveState();
    calculateDrinks();
}

function openEditDrink(type, idx) {
    const d = state.drinks[type][idx];
    document.getElementById('editDrinkType').value = type;
    document.getElementById('editDrinkIdx').value = idx;
    document.getElementById('editDrinkTitle').textContent = 'Edit: ' + d.name;
    document.getElementById('editDrinkName').value = d.name;
    document.getElementById('editDrinkDetail').value = d.detail;
    document.getElementById('editDrinkPrice').value = d.pricePerUnit;
    document.getElementById('editDrinkPfand').value = d.pfand || 0;
    document.getElementById('editDrinkUnit').value = d.unit;
    document.getElementById('editDrinkQtyOverride').value = d.qtyOverride || 0;
    document.getElementById('editDrinkModal').classList.add('show');
}

function saveDrinkEdit() {
    const type = document.getElementById('editDrinkType').value;
    const idx = parseInt(document.getElementById('editDrinkIdx').value);
    const d = state.drinks[type][idx];
    d.name = document.getElementById('editDrinkName').value.trim();
    d.detail = document.getElementById('editDrinkDetail').value.trim();
    d.pricePerUnit = parseFloat(document.getElementById('editDrinkPrice').value) || 0;
    d.pfand = parseFloat(document.getElementById('editDrinkPfand').value) || 0;
    d.unit = document.getElementById('editDrinkUnit').value.trim();
    d.qtyOverride = parseInt(document.getElementById('editDrinkQtyOverride').value) || 0;
    saveState();
    closeModal('editDrinkModal');
    calculateDrinks();
}

function removeDrink(type, idx) {
    if (!confirm('Remove "' + state.drinks[type][idx].name + '" from the list?')) return;
    state.drinks[type].splice(idx, 1);
    saveState();
    calculateDrinks();
}

function openAddDrinkModal() {
    document.getElementById('newDrinkName').value = '';
    document.getElementById('newDrinkDetail').value = '';
    document.getElementById('newDrinkPrice').value = '';
    document.getElementById('newDrinkPfand').value = '0';
    document.getElementById('newDrinkRate').value = '0.05';
    document.getElementById('addDrinkModal').classList.add('show');
}

function addNewDrink() {
    const name = document.getElementById('newDrinkName').value.trim();
    if (!name) return;
    const type = document.getElementById('newDrinkType').value;
    state.drinks[type].push({
        name: name,
        detail: document.getElementById('newDrinkDetail').value.trim(),
        pricePerUnit: parseFloat(document.getElementById('newDrinkPrice').value) || 0,
        pfand: parseFloat(document.getElementById('newDrinkPfand').value) || 0,
        unit: document.getElementById('newDrinkUnit').value.trim() || 'Flaschen',
        perPersonPerHour: parseFloat(document.getElementById('newDrinkRate').value) || 0.05,
        qtyOverride: 0,
        icon: type === 'alcoholic' ? '\uD83C\uDF7A' : '\uD83E\uDD64'
    });
    saveState();
    closeModal('addDrinkModal');
    calculateDrinks();
}

// ===== SHOPPING LIST =====
function renderShoppingList() {
    const el = document.getElementById('shoppingListContent');
    const guests = parseInt(document.getElementById('drinkGuests').value) || 50;
    const hours = parseInt(document.getElementById('drinkHours').value) || 5;
    const mult = PROFILE_MULT[document.getElementById('drinkProfile').value];

    let html = '';
    let grandTotal = 0, grandPfand = 0, itemCount = 0;

    // Alcoholic section
    if (state.drinks.alcoholic.length) {
        let sectionTotal = 0;
        html += '<div class="shop-section"><div class="shop-section-title"><span>Alcoholic Drinks</span></div>';
        state.drinks.alcoholic.forEach((d, i) => {
            const qty = getDrinkQty(d, guests, hours, mult);
            const cost = qty * d.pricePerUnit;
            const pfand = qty * (d.pfand || 0);
            sectionTotal += cost + pfand;
            grandTotal += cost; grandPfand += pfand; itemCount++;
            const key = 'alc-' + i;
            const bought = state.shoppingBought[key] ? ' bought' : '';
            const checked = state.shoppingBought[key] ? ' checked' : '';
            html += '<div class="shop-item' + bought + '"><input type="checkbox"' + checked + ' onchange="toggleShopBought(\'' + key + '\')"><span class="shop-item-name">' + d.icon + ' ' + escHtml(d.name) + '</span><span class="shop-item-qty">' + qty + ' ' + escHtml(d.unit) + '</span>' + (d.pfand > 0 ? '<span class="shop-item-pfand">Pfand \u20AC' + pfand.toFixed(2) + '</span>' : '<span class="shop-item-pfand"></span>') + '<span class="shop-item-cost">\u20AC' + cost.toFixed(2) + '</span></div>';
        });
        html += '</div>';
    }

    // Non-Alcoholic section
    if (state.drinks.nonAlcoholic.length) {
        html += '<div class="shop-section"><div class="shop-section-title"><span>Non-Alcoholic Drinks</span></div>';
        state.drinks.nonAlcoholic.forEach((d, i) => {
            const qty = getDrinkQty(d, guests, hours, mult);
            const cost = qty * d.pricePerUnit;
            const pfand = qty * (d.pfand || 0);
            grandTotal += cost; grandPfand += pfand; itemCount++;
            const key = 'non-' + i;
            const bought = state.shoppingBought[key] ? ' bought' : '';
            const checked = state.shoppingBought[key] ? ' checked' : '';
            html += '<div class="shop-item' + bought + '"><input type="checkbox"' + checked + ' onchange="toggleShopBought(\'' + key + '\')"><span class="shop-item-name">' + d.icon + ' ' + escHtml(d.name) + '</span><span class="shop-item-qty">' + qty + ' ' + escHtml(d.unit) + '</span>' + (d.pfand > 0 ? '<span class="shop-item-pfand">Pfand \u20AC' + pfand.toFixed(2) + '</span>' : '<span class="shop-item-pfand"></span>') + '<span class="shop-item-cost">\u20AC' + cost.toFixed(2) + '</span></div>';
        });
        html += '</div>';
    }

    // Custom items
    if (state.customShoppingItems.length) {
        html += '<div class="shop-section"><div class="shop-section-title"><span>Custom Items</span></div>';
        state.customShoppingItems.forEach((item, i) => {
            grandTotal += item.price || 0; itemCount++;
            const key = 'custom-' + i;
            const bought = state.shoppingBought[key] ? ' bought' : '';
            const checked = state.shoppingBought[key] ? ' checked' : '';
            html += '<div class="shop-item' + bought + '"><input type="checkbox"' + checked + ' onchange="toggleShopBought(\'' + key + '\')"><span class="shop-item-name">' + escHtml(item.name) + ' <span style="font-size:11px;color:#888;">(' + escHtml(item.category) + ')</span></span><span class="shop-item-qty">' + item.qty + 'x</span><span class="shop-item-pfand"></span><span class="shop-item-cost">' + (item.price > 0 ? '\u20AC' + item.price.toFixed(2) : '\u2014') + '</span><button class="btn-ghost" onclick="removeCustomItem(' + i + ')" style="margin-left:4px;">&times;</button></div>';
        });
        html += '</div>';
    }

    // Totals
    const boughtCount = Object.values(state.shoppingBought).filter(Boolean).length;
    html += '<div class="shop-totals">' +
        '<div class="shop-total-item"><div class="shop-total-value">' + itemCount + '</div><div class="shop-total-label">Total Items</div></div>' +
        '<div class="shop-total-item"><div class="shop-total-value">' + boughtCount + '/' + itemCount + '</div><div class="shop-total-label">Purchased</div></div>' +
        '<div class="shop-total-item"><div class="shop-total-value">\u20AC' + grandPfand.toFixed(2) + '</div><div class="shop-total-label">Total Pfand</div></div>' +
        '<div class="shop-total-item" style="background:#1a1a1a;color:#fff;border-radius:10px;"><div class="shop-total-value">\u20AC' + (grandTotal + grandPfand).toFixed(0) + '</div><div class="shop-total-label" style="color:rgba(255,255,255,.7);">Grand Total (incl. Pfand)</div></div>' +
    '</div>';

    el.innerHTML = html;
}

function toggleShopBought(key) {
    state.shoppingBought[key] = !state.shoppingBought[key];
    saveState();
    renderShoppingList();
}

function openCustomItemModal() {
    document.getElementById('customItemName').value = '';
    document.getElementById('customItemQty').value = '1';
    document.getElementById('customItemPrice').value = '0';
    document.getElementById('customItemModal').classList.add('show');
}

function addCustomShoppingItem() {
    const name = document.getElementById('customItemName').value.trim();
    if (!name) return;
    state.customShoppingItems.push({
        name,
        qty: parseInt(document.getElementById('customItemQty').value) || 1,
        price: parseFloat(document.getElementById('customItemPrice').value) || 0,
        category: document.getElementById('customItemCategory').value
    });
    saveState();
    closeModal('customItemModal');
    renderShoppingList();
}

function removeCustomItem(idx) {
    state.customShoppingItems.splice(idx, 1);
    saveState();
    renderShoppingList();
}

function printShoppingList() {
    window.print();
}

// ===== THEMES =====
function renderThemes() {
    const grid = document.getElementById('themesGrid');
    grid.innerHTML = THEMES.map(t => {
        const selected = state.selectedTheme === t.id;
        return '<div class="theme-card' + (selected ? ' selected' : '') + '">' +
            '<div class="theme-banner" style="background:' + t.bannerBg + ';">' + t.banner + (selected ? '<div class="theme-banner-label">SELECTED</div>' : '') + '</div>' +
            '<div class="theme-body">' +
                '<div class="theme-name">' + escHtml(t.name) + '</div>' +
                '<div class="theme-tagline">' + escHtml(t.tagline) + '</div>' +
                '<div class="theme-desc">' + escHtml(t.desc) + '</div>' +
                '<div class="theme-ideas"><div class="theme-ideas-title">Decoration & Activity Ideas</div>' +
                    t.ideas.map(idea => '<div class="theme-idea-item">' + escHtml(idea) + '</div>').join('') +
                '</div>' +
                '<div class="theme-footer">' +
                    (selected
                        ? '<button class="btn btn-outline btn-sm" onclick="deselectTheme()">Deselect</button>'
                        : '<button class="btn btn-primary btn-sm" onclick="selectTheme(\'' + t.id + '\')">Use This Theme</button>') +
                '</div>' +
            '</div>' +
        '</div>';
    }).join('');

    // Update banner
    const banner = document.getElementById('selectedThemeBanner');
    if (state.selectedTheme) {
        const t = THEMES.find(x => x.id === state.selectedTheme);
        if (t) {
            banner.style.display = 'flex';
            banner.innerHTML = '<div><div class="theme-selected-text">' + t.banner + ' Selected Theme: ' + escHtml(t.name) + '</div><div class="theme-selected-sub">' + escHtml(t.tagline) + '</div></div><button class="btn btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,.3);" onclick="deselectTheme()">Change</button>';
        }
    } else {
        banner.style.display = 'none';
    }
}

function selectTheme(id) {
    state.selectedTheme = id;
    saveState();
    renderThemes();
}

function deselectTheme() {
    state.selectedTheme = null;
    saveState();
    renderThemes();
}

// ===== BUDGET =====
function saveExpense() {
    const desc = document.getElementById('expenseDescription').value.trim();
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    if (!desc || isNaN(amount)) return;
    state.expenses.push({ id: state.nextId++, category: document.getElementById('expenseCategory').value, description: desc, amount });
    saveState(); closeModal('budgetModal'); renderAll();
}

function deleteExpense(id) { state.expenses = state.expenses.filter(e => e.id !== id); saveState(); renderAll(); }

function updateBudget() {
    state.totalBudget = parseFloat(document.getElementById('totalBudgetInput').value) || 0;
    saveState(); renderBudget();
}

function renderBudget() {
    const spent = state.expenses.reduce((s, e) => s + e.amount, 0);
    const remaining = state.totalBudget - spent;
    const pct = state.totalBudget > 0 ? Math.min(100, (spent / state.totalBudget) * 100) : 0;
    document.getElementById('budgetTotal').textContent = '\u20AC' + state.totalBudget.toFixed(0);
    document.getElementById('budgetSpent').textContent = '\u20AC' + spent.toFixed(2);
    document.getElementById('budgetRemaining').textContent = '\u20AC' + remaining.toFixed(2);
    document.getElementById('budgetBar').style.width = pct + '%';
    document.getElementById('budgetBar').style.background = pct > 90 ? '#DC3545' : pct > 70 ? '#F59E0B' : '#1a1a1a';
    document.getElementById('statBudget').textContent = '\u20AC' + state.totalBudget.toFixed(0);
    const tbody = document.getElementById('budgetTableBody');
    if (!state.expenses.length) { tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No expenses yet</td></tr>'; }
    else { tbody.innerHTML = state.expenses.map(e => '<tr><td>' + escHtml(e.category) + '</td><td>' + escHtml(e.description) + '</td><td>\u20AC' + e.amount.toFixed(2) + '</td><td><button class="btn-ghost" onclick="deleteExpense(' + e.id + ')">&times;</button></td></tr>').join(''); }
}

// ===== TIMELINE =====
function saveTimelineEntry() {
    const time = document.getElementById('timelineTime').value;
    const activity = document.getElementById('timelineActivity').value.trim();
    if (!time || !activity) return;
    state.timeline.push({ id: state.nextId++, time, activity, responsible: document.getElementById('timelineResponsible').value, notes: document.getElementById('timelineNotes').value.trim() });
    state.timeline.sort((a, b) => a.time.localeCompare(b.time));
    saveState(); closeModal('timelineModal'); renderTimeline();
}

function deleteTimelineEntry(id) { state.timeline = state.timeline.filter(t => t.id !== id); saveState(); renderTimeline(); }

function renderTimeline() {
    const el = document.getElementById('timelineList');
    if (!state.timeline.length) { el.innerHTML = '<p class="empty-state">No timeline entries yet.</p>'; return; }
    el.innerHTML = state.timeline.map(t => {
        const resp = t.responsible ? (state.team.find(m => m.id === parseInt(t.responsible))?.name || '') : '';
        return '<div class="timeline-entry"><div style="display:flex;justify-content:space-between;align-items:start;"><div><div class="timeline-time">' + escHtml(t.time) + '</div><div class="timeline-activity">' + escHtml(t.activity) + '</div>' + (resp ? '<div class="timeline-responsible">' + escHtml(resp) + '</div>' : '') + (t.notes ? '<div class="timeline-notes">' + escHtml(t.notes) + '</div>' : '') + '</div><button class="btn-ghost" onclick="deleteTimelineEntry(' + t.id + ')">&times;</button></div></div>';
    }).join('');
}

// ===== VENDORS =====
function saveVendor() {
    const name = document.getElementById('vendorName').value.trim();
    if (!name) return;
    state.vendors.push({ id: state.nextId++, name, category: document.getElementById('vendorCategory').value, contact: document.getElementById('vendorContact').value.trim(), status: document.getElementById('vendorStatus').value, cost: parseFloat(document.getElementById('vendorCost').value) || 0 });
    saveState(); closeModal('vendorModal'); renderVendors();
}

function deleteVendor(id) { state.vendors = state.vendors.filter(v => v.id !== id); saveState(); renderVendors(); }

function renderVendors() {
    const tbody = document.getElementById('vendorTableBody');
    if (!state.vendors.length) { tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No vendors added yet</td></tr>'; return; }
    tbody.innerHTML = state.vendors.map(v => {
        const sc = {'Contacted':'contacted','Quote Received':'quote','Confirmed':'confirmed','Paid':'paid','Cancelled':'cancelled'}[v.status] || '';
        return '<tr><td><strong>' + escHtml(v.name) + '</strong></td><td>' + escHtml(v.category) + '</td><td>' + escHtml(v.contact) + '</td><td><span class="vendor-status vendor-status-' + sc + '">' + escHtml(v.status) + '</span></td><td>\u20AC' + v.cost.toFixed(2) + '</td><td><button class="btn-ghost" onclick="deleteVendor(' + v.id + ')">&times;</button></td></tr>';
    }).join('');
}

// ===== CHECKLIST =====
function initChecklist() {
    if (!state.checklist || Object.keys(state.checklist).length === 0) {
        state.checklist = {};
        for (const g in CHECKLIST_TEMPLATE) { state.checklist[g] = {}; CHECKLIST_TEMPLATE[g].forEach(item => { state.checklist[g][item] = false; }); }
        saveState();
    }
    renderChecklist();
}

function toggleChecklistItem(group, item) { state.checklist[group][item] = !state.checklist[group][item]; saveState(); renderChecklist(); }

function renderChecklist() {
    const body = document.getElementById('checklistBody');
    let total = 0, checked = 0, html = '';
    for (const g in state.checklist) {
        const items = state.checklist[g];
        html += '<div class="checklist-group"><div class="checklist-group-title">' + escHtml(g) + '</div>';
        for (const item in items) {
            total++; if (items[item]) checked++;
            html += '<div class="checklist-item' + (items[item] ? ' checked' : '') + '"><input type="checkbox"' + (items[item] ? ' checked' : '') + ' onchange="toggleChecklistItem(\'' + escAttr(g) + '\',\'' + escAttr(item) + '\')"><label onclick="toggleChecklistItem(\'' + escAttr(g) + '\',\'' + escAttr(item) + '\')">' + escHtml(item) + '</label></div>';
        }
        html += '</div>';
    }
    body.innerHTML = html;
    document.getElementById('checklistProgress').textContent = (total > 0 ? Math.round((checked/total)*100) : 0) + '% Complete (' + checked + '/' + total + ')';
}

// ===== OVERVIEW =====
function renderOverview() {
    const done = state.tasks.filter(t => t.status === 'done').length;
    document.getElementById('statTasksDone').textContent = done + '/' + state.tasks.length;
    const catEl = document.getElementById('categoryProgress');
    if (!state.tasks.length) { catEl.innerHTML = '<p class="empty-state">Add tasks to see progress</p>'; }
    else {
        const cats = {};
        state.tasks.forEach(t => { if (!cats[t.category]) cats[t.category] = { total:0, done:0 }; cats[t.category].total++; if (t.status==='done') cats[t.category].done++; });
        catEl.innerHTML = Object.entries(cats).map(([cat, data]) => '<div class="category-row"><span class="category-name">' + escHtml(cat) + '</span><div class="progress-bar-container"><div class="progress-bar" style="width:' + Math.round((data.done/data.total)*100) + '%"></div></div><span class="category-count">' + data.done + '/' + data.total + '</span></div>').join('');
    }
    const deadlineEl = document.getElementById('upcomingDeadlines');
    const upcoming = state.tasks.filter(t => t.deadline && t.status !== 'done').sort((a,b) => a.deadline.localeCompare(b.deadline)).slice(0,5);
    if (!upcoming.length) { deadlineEl.innerHTML = '<p class="empty-state">No upcoming deadlines</p>'; }
    else { deadlineEl.innerHTML = upcoming.map(t => '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #F5F5F5;"><div><div style="font-size:13px;font-weight:500;">' + escHtml(t.title) + '</div>' + getCategoryTag(t.category) + '</div><div style="font-size:12px;color:#888;">' + new Date(t.deadline).toLocaleDateString('de-DE') + '</div></div>').join(''); }
}

// ===== RENDER ALL =====
function renderAll() { renderTasks(); renderTeam(); renderBudget(); renderTimeline(); renderVendors(); renderOverview(); refreshAssigneeDropdowns(); }

// ===== EXPORT =====
function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cafekoz-party-data.json'; a.click();
}

function editEventDetails() {
    const guests = prompt('Expected number of guests:', document.getElementById('drinkGuests').value);
    if (guests !== null) { document.getElementById('drinkGuests').value = guests; calculateDrinks(); }
}

// ===== UTILS =====
function escHtml(str) { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }
function escAttr(str) { return str.replace(/'/g, "\\'").replace(/"/g, '&quot;'); }

document.addEventListener('DOMContentLoaded', init);
