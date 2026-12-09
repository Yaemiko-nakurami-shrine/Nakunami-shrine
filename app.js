const ADMIN_EMAIL = 'damiensoaresbrito@gmail.com';
const ROLES = { VISITOR: 'visitante', MEMBER: 'membro', ADMIN: 'administrador' };

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
}

function getUsers() {
    return readStorage('shrine_users', []);
}

function getPosts() {
    return readStorage('shrine_posts', []);
}

function getCurrentUser() {
    return readStorage('current_user', null);
}

function saveCurrentUser(user) {
    if (user) localStorage.setItem('current_user', JSON.stringify(user));
    else localStorage.removeItem('current_user');
}

function initializeData() {
    if (!localStorage.getItem('shrine_users')) {
        localStorage.setItem('shrine_users', JSON.stringify([
            { name: 'Yae Miko', email: ADMIN_EMAIL, password: 'admin123', role: ROLES.ADMIN, createdAt: new Date().toISOString() },
            { name: 'Miko Devotee', email: 'miko@shrine.jp', password: 'kitsune123', role: ROLES.MEMBER, createdAt: new Date().toISOString() },
            { name: 'Traveler', email: 'traveler@teyvat.com', password: 'teyvat2025', role: ROLES.VISITOR, createdAt: new Date().toISOString() }
        ]));
    }

    if (!localStorage.getItem('shrine_posts')) {
        localStorage.setItem('shrine_posts', JSON.stringify([
            {
                id: 'welcome-post',
                authorEmail: 'miko@shrine.jp',
                authorName: 'Miko Devotee',
                content: 'A energia do santuário está serena hoje.',
                likes: [],
                comments: [],
                timestamp: new Date().toISOString(),
                displayTime: new Date().toLocaleString('pt-BR')
            }
        ]));
    }
}

function openAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (!modal) return;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    switchToLogin();
}

function closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
}

function switchToSignUp() {
    document.getElementById('login-form').classList.remove('active');
    document.getElementById('signup-form').classList.add('active');
}

function switchToLogin() {
    document.getElementById('signup-form').classList.remove('active');
    document.getElementById('login-form').classList.add('active');
}

function showWelcome(name) {
    const screen = document.getElementById('welcome-screen');
    const nameElement = document.getElementById('welcome-name');
    if (!screen || !nameElement) return;
    nameElement.textContent = name;
    screen.hidden = false;
    screen.style.display = 'grid';
    setTimeout(() => {
        screen.style.display = 'none';
        screen.hidden = true;
    }, 1600);
}

function handleLogin(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim().toLowerCase();
    const password = String(data.get('password'));
    const users = getUsers();
    const user = users.find(item =>
        String(item.email).toLowerCase() === email && item.password === password
    );

    if (!user) {
        window.alert('Email ou senha inválidos.');
        return;
    }

    if (email === ADMIN_EMAIL) user.role = ROLES.ADMIN;
    saveCurrentUser(user);
    event.currentTarget.reset();
    closeAuthModal();
    showWelcome(user.name);
    refreshUserInterface();
}

function handleSignUp(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    const email = String(data.get('email')).trim().toLowerCase();
    const password = String(data.get('password'));
    const confirmPassword = String(data.get('confirmPassword'));

    if (!name || !email || !password) {
        window.alert('Preencha todos os campos.');
        return;
    }
    if (password !== confirmPassword) {
        window.alert('As senhas não correspondem.');
        return;
    }
    if (password.length < 6) {
        window.alert('A senha deve ter pelo menos 6 caracteres.');
        return;
    }

    const users = getUsers();
    if (users.some(item => String(item.email).toLowerCase() === email)) {
        window.alert('Este email já está registrado.');
        return;
    }

    const role = email === ADMIN_EMAIL ? ROLES.ADMIN : ROLES.MEMBER;
    const user = { name, email, password, role, createdAt: new Date().toISOString() };
    users.push(user);
    localStorage.setItem('shrine_users', JSON.stringify(users));
    saveCurrentUser(user);
    event.currentTarget.reset();
    closeAuthModal();
    showWelcome(name);
    refreshUserInterface();
}

function logout() {
    saveCurrentUser(null);
    refreshUserInterface();
}

function refreshUserInterface() {
    const user = getCurrentUser();
    const authButton = document.querySelector('.auth-btn');
    const gate = document.getElementById('community-gate');
    const content = document.getElementById('community-content');
    const adminToggle = document.getElementById('admin-toggle');

    if (user) {
        if (authButton) {
            authButton.textContent = user.name;
            authButton.onclick = logout;
        }
        if (gate) gate.hidden = true;
        if (content) content.hidden = false;
        if (adminToggle) adminToggle.hidden = user.email !== ADMIN_EMAIL || user.role !== ROLES.ADMIN;
        loadFeed();
        loadProfile();
        loadExplore();
    } else {
        if (authButton) {
            authButton.textContent = 'Entrar';
            authButton.onclick = openAuthModal;
        }
        if (gate) gate.hidden = false;
        if (content) content.hidden = true;
        if (adminToggle) adminToggle.hidden = true;
    }
}

function createPost(event) {
    event.preventDefault();
    const user = getCurrentUser();
    const input = document.getElementById('post-content');
    const content = input.value.trim();
    if (!user) return;
    if (!content) {
        window.alert('Escreva algo antes de publicar.');
        return;
    }

    const posts = getPosts();
    posts.unshift({
        id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        authorEmail: user.email,
        authorName: user.name,
        content,
        likes: [],
        comments: [],
        timestamp: new Date().toISOString(),
        displayTime: new Date().toLocaleString('pt-BR')
    });
    localStorage.setItem('shrine_posts', JSON.stringify(posts));
    input.value = '';
    loadFeed();
    loadProfile();
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function loadFeed() {
    const container = document.getElementById('posts-feed');
    if (!container) return;
    container.replaceChildren();
    const posts = getPosts();
    const user = getCurrentUser();

    if (posts.length === 0) {
        container.appendChild(element('p', 'post-meta', 'Nenhuma publicação ainda.'));
        return;
    }

    posts.forEach(post => {
        const card = element('article', 'post-card');
        const header = element('strong', '', post.authorName);
        const time = element('div', 'post-meta', post.displayTime);
        const content = element('p', '', post.content);
        card.append(header, time, content);

        if (user) {
            const actions = element('div', 'post-actions');
            const liked = (post.likes || []).includes(user.email);
            const likeButton = element('button', 'small-button', `${liked ? '♥' : '♡'} ${(post.likes || []).length}`);
            likeButton.type = 'button';
            likeButton.addEventListener('click', () => toggleLike(post.id));
            actions.appendChild(likeButton);
            card.appendChild(actions);
        }
        container.appendChild(card);
    });
}

function toggleLike(postId) {
    const user = getCurrentUser();
    if (!user) return;
    const posts = getPosts();
    const post = posts.find(item => item.id === postId);
    if (!post) return;
    post.likes = post.likes || [];
    const index = post.likes.indexOf(user.email);
    if (index >= 0) post.likes.splice(index, 1);
    else post.likes.push(user.email);
    localStorage.setItem('shrine_posts', JSON.stringify(posts));
    loadFeed();
}

function loadProfile() {
    const user = getCurrentUser();
    if (!user) return;
    const card = document.getElementById('profile-card');
    const profilePosts = document.getElementById('profile-posts');
    if (card) {
        card.replaceChildren(
            element('h3', '', user.name),
            element('p', 'post-meta', user.email),
            element('p', '', `Papel: ${user.role}`)
        );
    }
    if (profilePosts) {
        profilePosts.replaceChildren();
        const posts = getPosts().filter(post => post.authorEmail === user.email);
        posts.forEach(post => profilePosts.appendChild(element('article', 'post-card', post.content)));
        if (!posts.length) profilePosts.appendChild(element('p', 'post-meta', 'Você ainda não publicou nada.'));
    }
}

function loadExplore() {
    const container = document.getElementById('explore-users');
    const user = getCurrentUser();
    if (!container || !user) return;
    container.replaceChildren();

    getUsers()
        .filter(item => item.email !== user.email)
        .forEach(item => {
            const card = element('article', 'user-card');
            card.append(
                element('strong', '', item.name),
                element('span', 'post-meta', item.email),
                element('span', '', `Papel: ${item.role}`)
            );
            container.appendChild(card);
        });
}

function openAdminPanel() {
    const user = getCurrentUser();
    if (!user || user.email !== ADMIN_EMAIL) return;
    const modal = document.getElementById('admin-panel');
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    displayAllUsers();
}

function closeAdminPanel() {
    const modal = document.getElementById('admin-panel');
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
}

function requireAdmin() {
    const user = getCurrentUser();
    return Boolean(user && user.email === ADMIN_EMAIL && user.role === ROLES.ADMIN);
}

function displayAllUsers() {
    if (!requireAdmin()) return;
    const container = document.getElementById('admin-user-list');
    container.replaceChildren();
    getUsers().forEach(user => {
        const row = element('div', 'admin-user-row');
        row.append(
            element('strong', '', user.name),
            element('span', 'post-meta', ` — ${user.email} — ${user.role}`)
        );
        container.appendChild(row);
    });
}

function changeUserRole() {
    if (!requireAdmin()) return;
    const email = window.prompt('Email do usuário:');
    if (!email) return;
    const users = getUsers();
    const user = users.find(item => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) return window.alert('Usuário não encontrado.');
    if (user.email === ADMIN_EMAIL) return window.alert('Não é possível alterar o administrador.');
    user.role = window.confirm('Confirmar para tornar MEMBRO?\nCancelar para tornar VISITANTE.') ? ROLES.MEMBER : ROLES.VISITOR;
    localStorage.setItem('shrine_users', JSON.stringify(users));
    displayAllUsers();
}

function deleteUser() {
    if (!requireAdmin()) return;
    const email = window.prompt('Email do usuário a excluir:');
    if (!email) return;
    if (email.trim().toLowerCase() === ADMIN_EMAIL) return window.alert('Não é possível excluir o administrador.');
    const users = getUsers();
    const index = users.findIndex(item => item.email.toLowerCase() === email.trim().toLowerCase());
    if (index < 0) return window.alert('Usuário não encontrado.');
    if (!window.confirm(`Excluir ${users[index].name}?`)) return;
    users.splice(index, 1);
    localStorage.setItem('shrine_users', JSON.stringify(users));
    displayAllUsers();
}

function resetAllData() {
    if (!requireAdmin()) return;
    if (!window.confirm('Isto irá excluir usuários, posts e preferências locais. Continuar?')) return;
    ['shrine_users', 'shrine_posts', 'current_user'].forEach(key => localStorage.removeItem(key));
    initializeData();
    closeAdminPanel();
    refreshUserInterface();
}

function drawFortune() {
    const fortunes = [
        'Grande sorte: a luz de Narukami brilha sobre você.',
        'Boa sorte: um mensageiro kitsune traz boas notícias.',
        'Sorte modesta: siga com cuidado e confiança.',
        'Fortuna especial: um pequeno tesouro espera no seu caminho.',
        'Destino futuro: mudanças importantes estão próximas.'
    ];
    const result = fortunes[Math.floor(Math.random() * fortunes.length)];
    document.getElementById('fortune-text').textContent = result;
}

document.addEventListener('DOMContentLoaded', () => {
    initializeData();

    document.getElementById('login-form-element').addEventListener('submit', handleLogin);
    document.getElementById('signup-form-element').addEventListener('submit', handleSignUp);
    document.getElementById('post-form').addEventListener('submit', createPost);

    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('.tab-button').forEach(item => item.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
            button.classList.add('active');
            document.getElementById(`tab-${button.dataset.tab}`).classList.add('active');
        });
    });

    const navToggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            const open = navLinks.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', String(open));
        });
    }

    ['auth-modal', 'admin-panel'].forEach(id => {
        const modal = document.getElementById(id);
        modal.addEventListener('click', event => {
            if (event.target === modal) {
                if (id === 'auth-modal') closeAuthModal();
                else closeAdminPanel();
            }
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeAuthModal();
            closeAdminPanel();
        }
    });

    refreshUserInterface();
});
