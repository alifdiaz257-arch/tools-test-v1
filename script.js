// ===== KONFIGURASI =====
const GITHUB_CLIENT_ID = 'Ov23liXjMHvkz0WsiMOI';
const REDIRECT_URI = window.location.origin + window.location.pathname;

// ===== ELEMEN DOM =====
const ownerInput = document.getElementById('owner');
const repoInput = document.getElementById('repo');
const branchInput = document.getElementById('branch');
const pathInput = document.getElementById('path');
const fileInput = document.getElementById('fileInput');
const folderInput = document.getElementById('folderInput');
const dropZone = document.getElementById('dropZone');
const fileItems = document.getElementById('fileItems');
const fileCount = document.getElementById('fileCount');
const uploadBtn = document.getElementById('uploadBtn');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const progressDetail = document.getElementById('progressDetail');
const logOutput = document.getElementById('logOutput');
const loginBtn = document.getElementById('loginBtnNav');
const logoutBtn = document.getElementById('logoutBtnNav');
const userNameNav = document.getElementById('userNameNav');
const sidebarUsername = document.getElementById('sidebarUsername');
const sidebarStatus = document.getElementById('sidebarStatus');
const avatarPlaceholder = document.getElementById('avatarPlaceholder');
const statusText = document.getElementById('statusText');
const loginStatus = document.getElementById('loginStatus');
const loadingScreen = document.getElementById('loadingScreen');
const loadingText = document.getElementById('loadingText');
const listReposBtn = document.getElementById('listReposBtn');
const listReposSidebar = document.getElementById('listReposSidebar');
const repoList = document.getElementById('repoList');
const repoModal = document.getElementById('repoModal');
const repoModalList = document.getElementById('repoModalList');
const clearFilesBtn = document.getElementById('clearFiles');
const viewOnGithubBtn = document.getElementById('viewOnGithub');
const refreshReposBtn = document.getElementById('refreshRepos');
const themeToggle = document.getElementById('themeToggle');
const storageInfo = document.getElementById('storageInfo');

let selectedFiles = [];
let accessToken = null;
let userData = null;
let isDarkMode = true;

// ===== FUNGSI LOG =====
function log(message, type = 'info') {
    const div = document.createElement('div');
    div.className = `log-${type}`;
    const time = new Date().toLocaleTimeString();
    const icons = {
        success: '<i class="fas fa-check-circle"></i>',
        error: '<i class="fas fa-exclamation-circle"></i>',
        info: '<i class="fas fa-info-circle"></i>',
        warning: '<i class="fas fa-exclamation-triangle"></i>'
    };
    div.innerHTML = `${icons[type] || icons.info} [${time}] ${message}`;
    logOutput.appendChild(div);
    logOutput.scrollTop = logOutput.scrollHeight;
}

// ===== SHOW/HIDE LOADING =====
function showLoading(text = 'Memuat...') {
    loadingScreen.style.display = 'flex';
    loadingText.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
}

function hideLoading() {
    loadingScreen.style.display = 'none';
}

// ===== UPDATE STATUS =====
function updateStatus(message, isLoggedIn = false) {
    statusText.textContent = message;
    if (isLoggedIn) {
        loginStatus.className = 'status-bar logged-in';
        loginStatus.querySelector('i').className = 'fas fa-check-circle';
    } else {
        loginStatus.className = 'status-bar';
        loginStatus.querySelector('i').className = 'fas fa-info-circle';
    }
}

// ===== LOGIN/LOGOUT =====
function loginWithGitHub() {
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=repo,user`;
    window.location.href = authUrl;
}

function logout() {
    accessToken = null;
    userData = null;
    userNameNav.textContent = 'Belum Login';
    sidebarUsername.textContent = 'Belum Login';
    sidebarStatus.className = 'status-offline';
    sidebarStatus.innerHTML = '<i class="fas fa-circle"></i> Offline';
    avatarPlaceholder.innerHTML = '<i class="fas fa-user-circle"></i>';
    ownerInput.value = '';
    loginBtn.style.display = 'inline-flex';
    logoutBtn.style.display = 'none';
    listReposBtn.disabled = true;
    listReposSidebar.disabled = true;
    refreshReposBtn.disabled = true;
    updateStatus('🔴 Belum login. Silakan login dengan GitHub.', false);
    localStorage.removeItem('github_session');
    log('👋 Logout berhasil', 'info');
    repoList.style.display = 'none';
    uploadBtn.disabled = true;
}

// ===== SAVE/LOAD SESSION =====
function saveSession() {
    if (accessToken && userData) {
        localStorage.setItem('github_session', JSON.stringify({
            token: accessToken,
            user: userData,
            timestamp: Date.now()
        }));
    }
}

function loadSession() {
    try {
        const session = JSON.parse(localStorage.getItem('github_session'));
        if (session && session.token && session.user) {
            if (Date.now() - session.timestamp < 24 * 60 * 60 * 1000) {
                accessToken = session.token;
                updateUserUI(session.user);
                return true;
            }
        }
    } catch (e) {}
    return false;
}

// ===== UPDATE USER UI =====
function updateUserUI(user) {
    userData = user;
    userNameNav.textContent = user.login;
    sidebarUsername.textContent = user.login;
    sidebarStatus.className = 'status-online';
    sidebarStatus.innerHTML = '<i class="fas fa-circle"></i> Online';
    avatarPlaceholder.innerHTML = `<img src="${user.avatar_url}" alt="Avatar" style="width:40px;height:40px;border-radius:50%;" />`;
    ownerInput.value = user.login;
    loginBtn.style.display = 'none';
    logoutBtn.style.display = 'inline-flex';
    listReposBtn.disabled = false;
    listReposSidebar.disabled = false;
    refreshReposBtn.disabled = false;
    updateStatus(`✅ Login sebagai ${user.login}`, true);
    log(`👋 Selamat datang, ${user.login}!`, 'success');
    saveSession();
    checkConfig();
}

// ===== GET ACCESS TOKEN =====
async function getAccessToken(code) {
    try {
        const response = await fetch(`/api/auth?code=${code}`);
        const data = await response.json();
        if (data.token) {
            return data.token;
        } else {
            throw new Error('Gagal mendapatkan token');
        }
    } catch (error) {
        log(`❌ Error: ${error.message}`, 'error');
        return null;
    }
}

// ===== GET USER INFO =====
async function getUserInfo(token) {
    try {
        const response = await fetch('https://api.github.com/user', {
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });
        if (!response.ok) throw new Error('Gagal ambil data user');
        return await response.json();
    } catch (error) {
        throw error;
    }
}

// ===== LIST REPOSITORIES =====
async function listRepositories(token, username) {
    showLoading('Mengambil daftar repository...');
    try {
        const response = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });
        if (!response.ok) throw new Error('Gagal mengambil repo');
        const repos = await response.json();
        
        repoModalList.innerHTML = '';
        if (repos.length === 0) {
            repoModalList.innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:2rem;"><i class="fas fa-inbox" style="font-size:32px;display:block;margin-bottom:10px;"></i>Tidak ada repository</div>';
        } else {
            repos.forEach(repo => {
                const div = document.createElement('div');
                div.className = 'repo-item';
                const isPrivate = repo.private ? '🔒 Private' : '🌐 Public';
                div.innerHTML = `
                    <span class="repo-name"><i class="fas fa-book"></i> ${repo.name}</span>
                    <span class="repo-private">${isPrivate}</span>
                `;
                div.addEventListener('click', () => {
                    repoInput.value = repo.name;
                    repoModal.style.display = 'none';
                    log(`📁 Repository dipilih: ${repo.name}`, 'success');
                    checkConfig();
                });
                repoModalList.appendChild(div);
            });
        }
        
        repoModal.style.display = 'flex';
        hideLoading();
    } catch (error) {
        hideLoading();
        log(`❌ Gagal mengambil repo: ${error.message}`, 'error');
    }
}

// ===== UPDATE FILE LIST =====
function updateFileList() {
    fileItems.innerHTML = '';
    let totalSize = 0;
    
    if (selectedFiles.length === 0) {
        fileItems.innerHTML = `
            <li class="empty-state">
                <i class="fas fa-inbox"></i>
                <span>Belum ada file</span>
            </li>
        `;
        fileCount.innerHTML = '<i class="fas fa-file"></i> 0 file';
        uploadBtn.disabled = true;
        storageInfo.innerHTML = '<i class="fas fa-database"></i> 0 file';
        return;
    }
    
    selectedFiles.forEach((file, index) => {
        const li = document.createElement('li');
        const path = file.webkitRelativePath || file.name;
        const size = (file.size / 1024).toFixed(2) + ' KB';
        totalSize += file.size;
        
        li.innerHTML = `
            <span><i class="fas fa-file"></i> ${path}</span>
            <span class="file-size"><i class="fas fa-weight-hanging"></i> ${size}</span>
            <button class="remove-btn" onclick="removeFile(${index})"><i class="fas fa-times"></i></button>
        `;
        fileItems.appendChild(li);
    });
    
    const totalMB = (totalSize / 1024 / 1024).toFixed(2);
    fileCount.innerHTML = `<i class="fas fa-file"></i> ${selectedFiles.length} file (${totalMB} MB)`;
    storageInfo.innerHTML = `<i class="fas fa-database"></i> ${selectedFiles.length} file (${totalMB} MB)`;
    checkConfig();
}

// ===== REMOVE FILE =====
window.removeFile = function(index) {
    selectedFiles.splice(index, 1);
    updateFileList();
    log(`🗑️ File dihapus dari daftar`, 'info');
};

// ===== CHECK CONFIG =====
function checkConfig() {
    const isValid = accessToken !== null && 
                    repoInput.value.trim() !== '' && 
                    selectedFiles.length > 0;
    uploadBtn.disabled = !isValid;
    return isValid;
}

// ===== TRAVERSE FOLDER =====
function traverseFileTree(entry, files, path = '') {
    return new Promise((resolve) => {
        if (entry.isFile) {
            entry.file((file) => {
                if (path) {
                    Object.defineProperty(file, 'webkitRelativePath', {
                        value: path + file.name
                    });
                }
                files.push(file);
                resolve();
            });
        } else if (entry.isDirectory) {
            const reader = entry.createReader();
            reader.readEntries((entries) => {
                const promises = entries.map(child => {
                    const childPath = path + entry.name + '/';
                    return traverseFileTree(child, files, childPath);
                });
                Promise.all(promises).then(resolve);
            });
        } else {
            resolve();
        }
    });
}

// ===== READ FILE AS BASE64 =====
function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// ===== GET FILE SHA =====
async function getFileSha(token, owner, repo, path, branch) {
    try {
        const response = await fetch(
            `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`,
            {
                headers: {
                    'Authorization': `token ${token}`,
                    'Accept': 'application/vnd.github.v3+json'
                }
            }
        );
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Gagal cek file');
        const data = await response.json();
        return data.sha;
    } catch (error) {
        return null;
    }
}

// ===== UPLOAD TO GITHUB =====
async function uploadToGitHub() {
    if (!accessToken) {
        log('⚠️ Silakan login terlebih dahulu!', 'error');
        return;
    }
    
    const owner = ownerInput.value.trim();
    const repo = repoInput.value.trim();
    const branch = branchInput.value.trim() || 'main';
    const basePath = pathInput.value.trim();
    
    if (!repo) {
        log('⚠️ Masukkan nama repository!', 'error');
        return;
    }
    
    uploadBtn.disabled = true;
    progressFill.style.width = '0%';
    progressText.textContent = '0%';
    progressDetail.innerHTML = '<i class="fas fa-file"></i> 0 / 0 file';
    logOutput.innerHTML = '';
    
    let successCount = 0;
    let totalFiles = selectedFiles.length;
    
    log(`🚀 Memulai upload ke ${owner}/${repo} (branch: ${branch})`, 'info');
    
    for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const filePath = file.webkitRelativePath || file.name;
        const fullPath = basePath ? `${basePath}/${filePath}`.replace(/\/+/g, '/') : filePath;
        
        try {
            log(`⬆ Upload: ${fullPath}`, 'info');
            
            const content = await readFileAsBase64(file);
            const existingSha = await getFileSha(accessToken, owner, repo, fullPath, branch);
            
            const payload = {
                message: `Upload ${fullPath}`,
                content: content,
                branch: branch
            };
            
            if (existingSha) payload.sha = existingSha;
            
            const response = await fetch(
                `https://api.github.com/repos/${owner}/${repo}/contents/${fullPath}`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `token ${accessToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                }
            );
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Upload failed');
            }
            
            successCount++;
            log(`✅ Berhasil: ${fullPath}`, 'success');
            
        } catch (error) {
            log(`❌ Gagal: ${fullPath} - ${error.message}`, 'error');
        }
        
        const progress = ((i + 1) / totalFiles * 100);
        progressFill.style.width = `${progress}%`;
        progressText.textContent = `${Math.round(progress)}%`;
        progressDetail.innerHTML = `<i class="fas fa-file"></i> ${i + 1} / ${totalFiles} file`;
    }
    
    const resultMsg = `🎉 Selesai! ${successCount}/${totalFiles} file berhasil diupload`;
    log(resultMsg, successCount === totalFiles ? 'success' : 'warning');
    uploadBtn.disabled = false;
    
    if (successCount === totalFiles) {
        log('✨ Semua file berhasil diupload!', 'success');
    } else {
        log(`⚠️ ${totalFiles - successCount} file gagal diupload`, 'error');
    }
}

// ===== EVENT LISTENERS =====

// Login/Logout
loginBtn.addEventListener('click', loginWithGitHub);
logoutBtn.addEventListener('click', logout);

// Pilih File
document.getElementById('selectFilesBtn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
        selectedFiles = selectedFiles.concat(files);
        updateFileList();
        log(`${files.length} file ditambahkan`, 'success');
    }
    e.target.value = '';
});

// Pilih Folder
document.getElementById('selectFolderBtn').addEventListener('click', () => folderInput.click());
folderInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
        selectedFiles = selectedFiles.concat(files);
        updateFileList();
        log(`${files.length} file dari folder ditambahkan`, 'success');
    }
    e.target.value = '';
});

// Drag & Drop
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    
    const items = e.dataTransfer.items;
    const files = [];
    const promises = [];
    
    for (let item of items) {
        if (item.kind === 'file') {
            const entry = item.webkitGetAsEntry();
            if (entry) {
                promises.push(traverseFileTree(entry, files));
            }
        }
    }
    
    await Promise.all(promises);
    
    if (files.length > 0) {
        selectedFiles = selectedFiles.concat(files);
        updateFileList();
        log(`${files.length} file via drag & drop`, 'success');
    }
});

// Upload
uploadBtn.addEventListener('click', uploadToGitHub);

// List Repos
listReposBtn.addEventListener('click', async () => {
    if (accessToken && userData) {
        await listRepositories(accessToken, userData.login);
    }
});

listReposSidebar.addEventListener('click', async () => {
    if (accessToken && userData) {
        await listRepositories(accessToken, userData.login);
    }
});

// Refresh Repos
refreshReposBtn.addEventListener('click', async () => {
    if (accessToken && userData) {
        await listRepositories(accessToken, userData.login);
        log('🔄 Repository di-refresh', 'info');
    }
});

// Clear Files
clearFilesBtn.addEventListener('click', () => {
    if (selectedFiles.length > 0) {
        selectedFiles = [];
        updateFileList();
        log('🗑️ Semua file dibersihkan', 'info');
    }
});

// View on GitHub
viewOnGithubBtn.addEventListener('click', () => {
    const repo = repoInput.value.trim();
    const owner = ownerInput.value.trim();
    if (repo && owner) {
        window.open(`https://github.com/${owner}/${repo}`, '_blank');
    } else {
        log('⚠️ Pilih repository terlebih dahulu', 'warning');
    }
});

// Theme Toggle
themeToggle.addEventListener('click', () => {
    isDarkMode = !isDarkMode;
    document.body.style.background = isDarkMode ? 'var(--bg-primary)' : '#f6f8fa';
    document.body.style.color = isDarkMode ? 'var(--text-secondary)' : '#24292f';
    themeToggle.innerHTML = isDarkMode ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
    log(`🔄 Theme: ${isDarkMode ? 'Dark' : 'Light'}`, 'info');
});

// Modal Close
document.querySelector('.modal-close').addEventListener('click', () => {
    repoModal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === repoModal) {
        repoModal.style.display = 'none';
    }
});

// Check config on input change
repoInput.addEventListener('input', checkConfig);
branchInput.addEventListener('input', checkConfig);
pathInput.addEventListener('input', checkConfig);

// ===== INIT =====
async function init() {
    const hasSession = loadSession();
    
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    
    if (code && !hasSession) {
        showLoading('Mengambil token akses...');
        try {
            const token = await getAccessToken(code);
            if (token) {
                accessToken = token;
                const user = await getUserInfo(token);
                updateUserUI(user);
            } else {
                log('⚠️ Login OAuth gagal, silakan login manual', 'warning');
                updateStatus('🔴 Login OAuth gagal', false);
            }
        } catch (error) {
            log(`❌ Error: ${error.message}`, 'error');
            updateStatus('🔴 Error saat login', false);
        }
        hideLoading();
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    if (!accessToken && !hasSession) {
        updateStatus('🔴 Belum login. Silakan login dengan GitHub.', false);
    }
    
    updateFileList();
    log('🚀 GitHub Uploader siap!', 'info');
    if (!accessToken) {
        log('💡 Klik "Login" untuk memulai', 'info');
    } else {
        log('💡 Pilih repository dan file untuk upload', 'info');
    }
}

// Start
init();
