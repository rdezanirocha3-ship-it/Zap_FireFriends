document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // PARÂMETROS DA URL & IDENTIFICAÇÃO ÚNICA
  // ==========================================
  const urlParams = new URLSearchParams(window.location.search);
  const paramName = urlParams.get('nome');
  const paramEmail = urlParams.get('email');

  function generateUniqueCallId() {
    return 'ZF-' + Math.floor(100000 + Math.random() * 900000);
  }

  function getStoredCallId() {
    let callId = localStorage.getItem('userCallId');
    if (!callId) {
      callId = generateUniqueCallId();
      localStorage.setItem('userCallId', callId);
    }
    return callId;
  }

  // ==========================================
  // NOTIFICAÇÕES NATIVAS DO NAVEGADOR
  // ==========================================
  if ('Notification' in window && Notification.permission !== 'granted') {
    Notification.requestPermission();
  }

  function sendBrowserNotification(title, bodyText) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body: bodyText,
        icon: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/svgs/solid/fire.svg'
      });
    }
  }

  // ==========================================
  // ESTADO GLOBAL DA APLICAÇÃO (STATE)
  // ==========================================
  const state = {
    registeredUsers: JSON.parse(localStorage.getItem('registeredUsers')) || [
      { email: 'rdezanirocha3@gmail.com', name: 'Rodney', callId: 'ZF-100001' },
      { email: 'ana@gmail.com', name: 'Teste_1', callId: 'ZF-100002' }
    ],
    currentUser: {
      id: 'user-me',
      name: paramName || localStorage.getItem('userName') || 'Rodney',
      email: (paramEmail || localStorage.getItem('userEmail') || 'rdezanirocha3@gmail.com').toLowerCase(),
      callId: getStoredCallId(),
      bio: localStorage.getItem('userBio') || 'Disponível no Zap Fire',
      avatar: localStorage.getItem('userAvatar') || ''
    },
    contacts: JSON.parse(localStorage.getItem('zapfire_contacts')) || [
      { id: '1', name: 'Teste_1', email: 'ana@gmail.com', callId: 'ZF-100002', bio: 'Ocupada', avatar: '' }
    ],
    activeChat: null,
    peer: null,

    // Áudio
    isRecording: false,
    mediaRecorder: null,
    audioChunks: [],
    recordingTimerInterval: null,
    recordingSeconds: 0,

    // Chamadas
    currentCall: null,
    localStream: null,
    isMicMuted: false,
    isCamOff: false
  };

  if (paramName) localStorage.setItem('userName', paramName);
  if (paramEmail) localStorage.setItem('userEmail', state.currentUser.email);

  // ==========================================
  // MAPEAMENTO DOS ELEMENTOS DO DOM
  // ==========================================
  const dom = {
    // Layout & Telas
    sidebar: document.getElementById('sidebar'),
    chatArea: document.getElementById('chat-area'),
    authScreen: document.getElementById('auth-screen'),
    appScreen: document.getElementById('app-screen'),

    // Autenticação
    authTitle: document.getElementById('auth-title'),
    usernameGroup: document.getElementById('username-group'),
    authUsername: document.getElementById('auth-username'),
    authEmail: document.getElementById('auth-email'),
    authPassword: document.getElementById('auth-password'),
    togglePassword: document.getElementById('toggle-password'),
    authPrimaryBtn: document.getElementById('auth-primary-btn'),
    authToggleBtn: document.getElementById('auth-toggle-btn'),
    authToggleText: document.getElementById('auth-toggle-text'),
    btnForgotPassword: document.getElementById('btn-forgot-password'),

    // Header & Sidebar
    profileTrigger: document.getElementById('profile-trigger'),
    myAvatar: document.getElementById('my-avatar'),
    myUsername: document.getElementById('my-username'),
    btnCreateGroup: document.getElementById('btn-create-group'),
    btnAddContact: document.getElementById('btn-add-contact'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    themeDropdown: document.getElementById('theme-dropdown'),
    btnLogout: document.getElementById('btn-logout'),
    searchContacts: document.getElementById('search-contacts'),
    contactsList: document.getElementById('contacts-list'),

    // Área do Chat
    noChatSelected: document.getElementById('no-chat-selected'),
    activeChatContainer: document.getElementById('active-chat'),
    btnBackContacts: document.getElementById('btn-back-contacts'),
    targetProfileTrigger: document.getElementById('target-profile-trigger'),
    chatTargetAvatar: document.getElementById('chat-target-avatar'),
    chatTargetName: document.getElementById('chat-target-name'),
    chatTargetStatus: document.getElementById('chat-target-status'),
    btnVoiceCall: document.getElementById('btn-voice-call'),
    btnVideoCall: document.getElementById('btn-video-call'),
    chatMenuBtn: document.getElementById('chat-menu-btn'),
    chatOptionsMenu: document.getElementById('chat-options-menu'),
    menuLimparConversa: document.getElementById('menu-limpar-conversa'),
    menuApagarConversa: document.getElementById('menu-apagar-conversa'),
    menuExcluirContato: document.getElementById('menu-excluir-contato'),
    chatBox: document.getElementById('chat-box'),

    // Barra de Envio
    emojiBtn: document.getElementById('emoji-btn'),
    emojiPicker: document.getElementById('emoji-picker'),
    messageInput: document.getElementById('message-input'),
    recordingTimer: document.getElementById('recording-timer'),
    audioBtn: document.getElementById('audio-btn'),
    sendBtn: document.getElementById('send-btn'),

    // Modais
    forgotModal: document.getElementById('forgot-modal'),
    forgotEmail: document.getElementById('forgot-email'),
    closeForgotModal: document.getElementById('close-forgot-modal'),
    btnForgotCancel: document.getElementById('btn-forgot-cancel'),
    btnForgotSubmit: document.getElementById('btn-forgot-submit'),

    addContactModal: document.getElementById('add-contact-modal'),
    closeAddModal: document.getElementById('close-add-modal'),
    newContactEmail: document.getElementById('new-contact-email'),
    btnSaveContact: document.getElementById('btn-save-contact'),

    createGroupModal: document.getElementById('create-group-modal'),
    closeGroupModal: document.getElementById('close-group-modal'),
    groupNameInput: document.getElementById('group-name-input'),
    groupMembersSelectList: document.getElementById('group-members-select-list'),
    btnSaveGroup: document.getElementById('btn-save-group'),

    profileModal: document.getElementById('profile-modal'),
    closeProfileModal: document.getElementById('close-profile-modal'),
    profileModalTitle: document.getElementById('profile-modal-title'),
    modalUserAvatar: document.getElementById('modal-user-avatar'),
    btnChangeAvatar: document.getElementById('btn-change-avatar'),
    inputAvatarFile: document.getElementById('input-avatar-file'),
    modalUserName: document.getElementById('modal-user-name'),
    btnEditName: document.getElementById('btn-edit-name'),
    modalUserCallId: document.getElementById('modal-user-call-id'),
    modalUserEmail: document.getElementById('modal-user-email'),
    btnEditEmail: document.getElementById('btn-edit-email'),
    modalUserBio: document.getElementById('modal-user-bio'),
    btnEditBio: document.getElementById('btn-edit-bio'),
    contactActionButtons: document.getElementById('contact-action-buttons'),
    btnBlockContact: document.getElementById('btn-block-contact'),

    // Modal de Chamadas
    callModal: document.getElementById('call-modal'),
    callContactName: document.getElementById('call-contact-name'),
    callStatus: document.getElementById('call-status'),
    localVideo: document.getElementById('local-video'),
    remoteVideo: document.getElementById('remote-video'),
    callToggleMic: document.getElementById('call-toggle-mic'),
    callToggleCam: document.getElementById('call-toggle-cam'),
    callEndBtn: document.getElementById('call-end-btn')
  };

  function toggleModal(modalEl, show) {
    if (!modalEl) return;
    if (show) modalEl.classList.remove('hidden');
    else modalEl.classList.add('hidden');
  }

  // ==========================================
  // PRESENÇA ONLINE / VISTO POR ÚLTIMO
  // ==========================================
  function setPresence(isOnline) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const presenceData = {
      online: isOnline,
      lastSeen: isOnline ? 'Online' : `Visto por último hoje às ${timeStr}`
    };
    localStorage.setItem(`presence_${state.currentUser.email}`, JSON.stringify(presenceData));
  }

  setPresence(true);
  window.addEventListener('beforeunload', () => setPresence(false));
  document.addEventListener('visibilitychange', () => {
    setPresence(document.visibilityState === 'visible');
  });

  function getPresence(email) {
    if (!email) return { online: false, lastSeen: 'Offline' };
    const data = localStorage.getItem(`presence_${email.toLowerCase()}`);
    if (data) return JSON.parse(data);
    return { online: false, lastSeen: 'Visto por último recentemente' };
  }

  // ==========================================
  // CONEXÃO PEERJS PARA CHAMADAS REAL-TIME
  // ==========================================
  function initPeerJS() {
    const cleanId = state.currentUser.callId.replace('-', '').toLowerCase();
    try {
      state.peer = new Peer(cleanId);
      
      state.peer.on('call', (incomingCall) => {
        sendBrowserNotification('Chamada Recebida!', 'Alguém está a ligar-lhe no Zap Fire.');
        if (confirm('A receber uma chamada de áudio/vídeo! Deseja atender?')) {
          navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((stream) => {
            state.localStream = stream;
            if (dom.localVideo) dom.localVideo.srcObject = stream;

            incomingCall.answer(stream);
            state.currentCall = incomingCall;
            toggleModal(dom.callModal, true);

            if (dom.callStatus) dom.callStatus.textContent = 'Em chamada • Conectado';

            incomingCall.on('stream', (remoteStream) => {
              if (dom.remoteVideo) dom.remoteVideo.srcObject = remoteStream;
            });

            incomingCall.on('close', () => stopCall());
          }).catch(() => alert('Não foi possível aceder à câmara/microfone.'));
        } else {
          incomingCall.close();
        }
      });
    } catch (err) {
      console.warn('Erro ao inicializar PeerJS:', err);
    }
  }
  initPeerJS();

  // ==========================================
  // HELPER DE AVATAR & RENDER DO PERFIL
  // ==========================================
  function setAvatarSrc(imgElement, avatarUrl, name) {
    if (!imgElement) return;
    if (avatarUrl) {
      imgElement.src = avatarUrl;
    } else {
      const initials = name ? name.substring(0, 2).toUpperCase() : 'ZF';
      imgElement.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=00a884&color=ffffff&size=150`;
    }
  }

  function renderUserProfile() {
    setAvatarSrc(dom.myAvatar, state.currentUser.avatar, state.currentUser.name);
    setAvatarSrc(dom.modalUserAvatar, state.currentUser.avatar, state.currentUser.name);
    if (dom.myUsername) dom.myUsername.textContent = state.currentUser.name;
    if (dom.modalUserName) dom.modalUserName.textContent = state.currentUser.name;
    if (dom.modalUserCallId) dom.modalUserCallId.textContent = state.currentUser.callId || 'ZF-000000';
    if (dom.modalUserEmail) dom.modalUserEmail.textContent = state.currentUser.email || 'Não informado';
    if (dom.modalUserBio) dom.modalUserBio.textContent = state.currentUser.bio;
  }

  // ==========================================
  // EDIÇÕES DO PERFIL
  // ==========================================
  if (dom.btnEditName) {
    dom.btnEditName.addEventListener('click', (e) => {
      e.stopPropagation();
      const newName = prompt('Digite o seu novo nome:', state.currentUser.name);
      if (newName && newName.trim()) {
        state.currentUser.name = newName.trim();
        localStorage.setItem('userName', state.currentUser.name);
        renderUserProfile();
      }
    });
  }

  if (dom.btnEditEmail) {
    dom.btnEditEmail.addEventListener('click', (e) => {
      e.stopPropagation();
      const newEmail = prompt('Digite o seu novo e-mail:', state.currentUser.email);
      if (newEmail && newEmail.trim()) {
        const cleanEmail = newEmail.trim().toLowerCase();
        state.currentUser.email = cleanEmail;
        localStorage.setItem('userEmail', cleanEmail);
        renderUserProfile();
      }
    });
  }

  if (dom.btnEditBio) {
    dom.btnEditBio.addEventListener('click', (e) => {
      e.stopPropagation();
      const newBio = prompt('Digite a sua nova bio / recado:', state.currentUser.bio);
      if (newBio && newBio.trim()) {
        state.currentUser.bio = newBio.trim();
        localStorage.setItem('userBio', state.currentUser.bio);
        renderUserProfile();
      }
    });
  }

  if (dom.btnChangeAvatar && dom.inputAvatarFile) {
    dom.btnChangeAvatar.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.inputAvatarFile.click();
    });

    dom.inputAvatarFile.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (e) {
        state.currentUser.avatar = e.target.result;
        localStorage.setItem('userAvatar', e.target.result);
        renderUserProfile();
      };
      reader.readAsDataURL(file);
    });
  }

  // ==========================================
  // AUTENTICAÇÃO E CADASTRO
  // ==========================================
  let isLoginMode = true;

  if (dom.authToggleBtn) {
    dom.authToggleBtn.addEventListener('click', () => {
      isLoginMode = !isLoginMode;
      dom.authTitle.innerHTML = isLoginMode
        ? '<i class="fa-solid fa-fire" style="color: var(--accent-color);"></i> Zap Fire'
        : '<i class="fa-solid fa-fire" style="color: var(--accent-color);"></i> Criar Conta';
      dom.usernameGroup.classList.toggle('hidden', isLoginMode);
      dom.authPrimaryBtn.textContent = isLoginMode ? 'Entrar' : 'Cadastrar';
      dom.authToggleText.textContent = isLoginMode ? 'Não tem uma conta?' : 'Já tem uma conta?';
      dom.authToggleBtn.textContent = isLoginMode ? 'Cadastrar-se' : 'Entrar';
    });
  }

  if (dom.authPrimaryBtn) {
    dom.authPrimaryBtn.addEventListener('click', () => {
      const emailInput = dom.authEmail.value.trim().toLowerCase();
      const nameInput = dom.authUsername.value.trim();

      if (!emailInput) {
        alert('Por favor, informe o seu e-mail.');
        return;
      }

      state.currentUser.email = emailInput;
      if (nameInput) state.currentUser.name = nameInput;

      localStorage.setItem('userEmail', emailInput);
      localStorage.setItem('userName', state.currentUser.name);

      dom.authScreen.classList.add('hidden');
      dom.appScreen.classList.remove('hidden');
      renderUserProfile();
      renderContactsList();
    });
  }

  if (dom.togglePassword) {
    dom.togglePassword.addEventListener('click', () => {
      const type = dom.authPassword.getAttribute('type') === 'password' ? 'text' : 'password';
      dom.authPassword.setAttribute('type', type);
      dom.togglePassword.classList.toggle('fa-eye');
      dom.togglePassword.classList.toggle('fa-eye-slash');
    });
  }

  if (dom.btnLogout) {
    dom.btnLogout.addEventListener('click', () => {
      dom.appScreen.classList.add('hidden');
      dom.authScreen.classList.remove('hidden');
    });
  }

  // RECUPERAÇÃO DE SENHA
  if (dom.btnForgotPassword) dom.btnForgotPassword.addEventListener('click', () => toggleModal(dom.forgotModal, true));
  if (dom.closeForgotModal) dom.closeForgotModal.addEventListener('click', () => toggleModal(dom.forgotModal, false));
  if (dom.btnForgotCancel) dom.btnForgotCancel.addEventListener('click', () => toggleModal(dom.forgotModal, false));

  if (dom.btnForgotSubmit) {
    dom.btnForgotSubmit.addEventListener('click', () => {
      const email = dom.forgotEmail ? dom.forgotEmail.value.trim() : '';
      if (!email) {
        alert('Por favor, introduza o seu e-mail de cadastro.');
        return;
      }
      alert(`Instruções de recuperação enviadas para: ${email}`);
      dom.forgotEmail.value = '';
      toggleModal(dom.forgotModal, false);
    });
  }

  // ==========================================
  // LISTA E PESQUISA DE CONTACTOS
  // ==========================================
  function saveContacts() {
    localStorage.setItem('zapfire_contacts', JSON.stringify(state.contacts));
  }

  function renderContactsList(filter = '') {
    if (!dom.contactsList) return;
    dom.contactsList.innerHTML = '';
    const filtered = state.contacts.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()));

    filtered.forEach(contact => {
      const presence = contact.isGroup ? { online: false, lastSeen: 'Grupo' } : getPresence(contact.email);
      const item = document.createElement('div');
      item.className = `contact-item ${state.activeChat && state.activeChat.id === contact.id ? 'active' : ''}`;

      const img = document.createElement('img');
      setAvatarSrc(img, contact.avatar, contact.name);

      const statusText = contact.isGroup ? 'Grupo' : (presence.online ? '🟢 Online' : `⚪ ${presence.lastSeen}`);

      const info = document.createElement('div');
      info.className = 'contact-info';
      info.innerHTML = `<strong>${contact.name}</strong><small>${contact.callId ? contact.callId + ' • ' : ''}${statusText}</small>`;

      item.appendChild(img);
      item.appendChild(info);

      item.addEventListener('click', () => selectChat(contact));
      dom.contactsList.appendChild(item);
    });
  }

  if (dom.searchContacts) {
    dom.searchContacts.addEventListener('input', (e) => {
      renderContactsList(e.target.value);
    });
  }

  // ==========================================
  // CHAVE DE CANAL DE MENSAGENS EM TEMPO REAL
  // ==========================================
  function getChannelKey(contact) {
    if (contact.isGroup) return `group_msgs_${contact.id}`;
    return 'msgs_' + [state.currentUser.email.toLowerCase(), contact.email.toLowerCase()].sort().join('_');
  }

  let lastMessageCount = 0;

  function renderMessages() {
    if (!dom.chatBox || !state.activeChat) return;

    const channelKey = getChannelKey(state.activeChat);
    const messages = JSON.parse(localStorage.getItem(channelKey)) || [];

    if (messages.length > lastMessageCount && lastMessageCount !== 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.sender !== state.currentUser.email) {
        sendBrowserNotification(`Mensagem de ${state.activeChat.name}`, lastMsg.content || 'Áudio recebido');
      }
    }
    lastMessageCount = messages.length;

    dom.chatBox.innerHTML = '';

    messages.forEach(msg => {
      const isSent = msg.sender === state.currentUser.email;
      const msgDiv = document.createElement('div');
      msgDiv.className = `message ${isSent ? 'sent' : 'received'}`;

      if (msg.kind === 'audio') {
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.src = msg.content;
        msgDiv.appendChild(audio);
      } else {
        const textSpan = document.createElement('span');
        textSpan.textContent = msg.content;
        msgDiv.appendChild(textSpan);
      }

      const metaDiv = document.createElement('div');
      metaDiv.className = 'message-meta';
      metaDiv.style.fontSize = '0.7rem';
      metaDiv.style.opacity = '0.7';
      metaDiv.style.display = 'flex';
      metaDiv.style.alignItems = 'center';
      metaDiv.style.justifyContent = 'flex-end';
      metaDiv.style.gap = '4px';
      metaDiv.style.marginTop = '4px';

      const timeSpan = document.createElement('span');
      timeSpan.textContent = msg.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      metaDiv.appendChild(timeSpan);

      if (isSent) {
        const checkIcon = document.createElement('i');
        checkIcon.className = 'fa-solid fa-check-double';
        checkIcon.style.color = '#34b7f1';
        metaDiv.appendChild(checkIcon);
      }

      msgDiv.appendChild(metaDiv);
      dom.chatBox.appendChild(msgDiv);
    });

    dom.chatBox.scrollTop = dom.chatBox.scrollHeight;
  }

  // ==========================================
  // SELEÇÃO E NAVEGAÇÃO DO CHAT
  // ==========================================
  function selectChat(contact) {
    state.activeChat = contact;
    lastMessageCount = 0;

    dom.noChatSelected.classList.add('hidden');
    dom.activeChatContainer.classList.remove('hidden');

    setAvatarSrc(dom.chatTargetAvatar, contact.avatar, contact.name);
    dom.chatTargetName.textContent = contact.name;

    const presence = contact.isGroup ? { online: false, lastSeen: 'Grupo' } : getPresence(contact.email);
    dom.chatTargetStatus.textContent = presence.online ? 'Online' : presence.lastSeen;

    if (window.innerWidth <= 768) {
      if (dom.sidebar) dom.sidebar.classList.add('mobile-hidden');
      if (dom.chatArea) dom.chatArea.classList.add('mobile-active');
    }

    renderContactsList(dom.searchContacts ? dom.searchContacts.value : '');
    renderMessages();
  }

  if (dom.btnBackContacts) {
    dom.btnBackContacts.addEventListener('click', () => {
      dom.activeChatContainer.classList.add('hidden');
      dom.noChatSelected.classList.remove('hidden');
      state.activeChat = null;

      if (dom.sidebar) dom.sidebar.classList.remove('mobile-hidden');
      if (dom.chatArea) dom.chatArea.classList.remove('mobile-active');
    });
  }

  // POLLING REPOSITÓRIO LOCAL DE MENSAGENS EM TEMPO REAL
  setInterval(() => {
    if (state.activeChat) {
      renderMessages();
      if (!state.activeChat.isGroup && dom.chatTargetStatus) {
        const presence = getPresence(state.activeChat.email);
        dom.chatTargetStatus.textContent = presence.online ? 'Online' : presence.lastSeen;
      }
    }
    renderContactsList(dom.searchContacts ? dom.searchContacts.value : '');
  }, 1500);

  // ==========================================
  // MENU OPÇÕES DO CHAT
  // ==========================================
  if (dom.chatMenuBtn && dom.chatOptionsMenu) {
    dom.chatMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.chatOptionsMenu.classList.toggle('hidden');
    });
  }

  function clearCurrentChat() {
    if (state.activeChat) {
      const channelKey = getChannelKey(state.activeChat);
      localStorage.removeItem(channelKey);
      renderMessages();
    }
    dom.chatOptionsMenu.classList.add('hidden');
  }

  if (dom.menuLimparConversa) dom.menuLimparConversa.addEventListener('click', clearCurrentChat);
  if (dom.menuApagarConversa) dom.menuApagarConversa.addEventListener('click', clearCurrentChat);

  if (dom.menuExcluirContato) {
    dom.menuExcluirContato.addEventListener('click', () => {
      if (!state.activeChat) return;
      if (confirm(`Tem a certeza que deseja apagar o contacto ${state.activeChat.name}?`)) {
        state.contacts = state.contacts.filter(c => c.id !== state.activeChat.id);
        saveContacts();
        state.activeChat = null;
        dom.activeChatContainer.classList.add('hidden');
        dom.noChatSelected.classList.remove('hidden');

        if (window.innerWidth <= 768) {
          if (dom.sidebar) dom.sidebar.classList.remove('mobile-hidden');
          if (dom.chatArea) dom.chatArea.classList.remove('mobile-active');
        }

        renderContactsList();
      }
      dom.chatOptionsMenu.classList.add('hidden');
    });
  }

  // ==========================================
  // MODAL DE PERFIL & ADICIONAR AMIGO
  // ==========================================
  if (dom.profileTrigger) {
    dom.profileTrigger.addEventListener('click', () => {
      dom.profileModalTitle.textContent = 'Meu Perfil';
      dom.btnChangeAvatar.classList.remove('hidden');
      if (dom.btnEditName) dom.btnEditName.classList.remove('hidden');
      if (dom.btnEditEmail) dom.btnEditEmail.classList.remove('hidden');
      if (dom.btnEditBio) dom.btnEditBio.classList.remove('hidden');
      dom.contactActionButtons.classList.add('hidden');
      renderUserProfile();
      toggleModal(dom.profileModal, true);
    });
  }

  if (dom.targetProfileTrigger) {
    dom.targetProfileTrigger.addEventListener('click', () => {
      if (!state.activeChat) return;
      dom.profileModalTitle.textContent = 'Perfil do Contacto';
      dom.btnChangeAvatar.classList.add('hidden');
      if (dom.btnEditName) dom.btnEditName.classList.add('hidden');
      if (dom.btnEditEmail) dom.btnEditEmail.classList.add('hidden');
      if (dom.btnEditBio) dom.btnEditBio.classList.add('hidden');
      dom.contactActionButtons.classList.remove('hidden');

      setAvatarSrc(dom.modalUserAvatar, state.activeChat.avatar, state.activeChat.name);
      dom.modalUserName.textContent = state.activeChat.name;
      if (dom.modalUserCallId) dom.modalUserCallId.textContent = state.activeChat.callId || 'ZF-000000';
      if (dom.modalUserEmail) dom.modalUserEmail.textContent = state.activeChat.email || 'Não informado';
      dom.modalUserBio.textContent = state.activeChat.bio || 'Sem recado disponível';
      toggleModal(dom.profileModal, true);
    });
  }

  if (dom.closeProfileModal) dom.closeProfileModal.addEventListener('click', () => toggleModal(dom.profileModal, false));
  if (dom.btnAddContact) dom.btnAddContact.addEventListener('click', () => toggleModal(dom.addContactModal, true));
  if (dom.closeAddModal) dom.closeAddModal.addEventListener('click', () => toggleModal(dom.addContactModal, false));

  if (dom.btnSaveContact) {
    dom.btnSaveContact.addEventListener('click', () => {
      const email = dom.newContactEmail.value.trim().toLowerCase();
      if (!email) return;

      if (email === state.currentUser.email) {
        alert('Não pode adicionar o seu próprio e-mail.');
        return;
      }

      if (state.contacts.some(c => c.email && c.email.toLowerCase() === email)) {
        alert('Este e-mail já existe na sua lista!');
        return;
      }

      const newContact = {
        id: 'contact-' + Date.now(),
        name: email.split('@')[0],
        email: email,
        callId: generateUniqueCallId(),
        bio: 'Disponível no Zap Fire',
        avatar: ''
      };

      state.contacts.push(newContact);
      saveContacts();
      dom.newContactEmail.value = '';
      toggleModal(dom.addContactModal, false);
      renderContactsList();
    });
  }

  // ==========================================
  // CRIAÇÃO DE GRUPO
  // ==========================================
  function renderGroupMembersSelect() {
    if (!dom.groupMembersSelectList) return;
    dom.groupMembersSelectList.innerHTML = '';

    state.contacts.forEach(contact => {
      if (contact.isGroup) return;
      const item = document.createElement('label');
      item.className = 'group-member-item';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = contact.id;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = contact.name;

      item.appendChild(checkbox);
      item.appendChild(nameSpan);
      dom.groupMembersSelectList.appendChild(item);
    });
  }

  if (dom.btnCreateGroup) {
    dom.btnCreateGroup.addEventListener('click', () => {
      if (dom.groupNameInput) dom.groupNameInput.value = '';
      renderGroupMembersSelect();
      toggleModal(dom.createGroupModal, true);
    });
  }

  if (dom.closeGroupModal) dom.closeGroupModal.addEventListener('click', () => toggleModal(dom.createGroupModal, false));

  if (dom.btnSaveGroup) {
    dom.btnSaveGroup.addEventListener('click', () => {
      const name = dom.groupNameInput ? dom.groupNameInput.value.trim() : '';
      if (!name) {
        alert('Por favor, introduza um nome para o grupo.');
        return;
      }

      const selectedCheckboxes = dom.groupMembersSelectList.querySelectorAll('input[type="checkbox"]:checked');

      const newGroup = {
        id: 'group-' + Date.now(),
        name: name,
        isGroup: true,
        callId: generateUniqueCallId(),
        bio: `Grupo • ${selectedCheckboxes.length + 1} membros`,
        avatar: ''
      };

      state.contacts.push(newGroup);
      saveContacts();
      if (dom.groupNameInput) dom.groupNameInput.value = '';
      toggleModal(dom.createGroupModal, false);
      renderContactsList();
    });
  }

  // ==========================================
  // SELETOR DE TEMAS
  // ==========================================
  if (dom.btnThemeToggle && dom.themeDropdown) {
    dom.btnThemeToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.themeDropdown.classList.toggle('hidden');
    });

    document.querySelectorAll('.theme-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.body.className = btn.getAttribute('data-theme');
        dom.themeDropdown.classList.add('hidden');
      });
    });
  }

  // ==========================================
  // EMOJIS E ENVIO DE MENSAGENS DE TEXTO
  // ==========================================
  if (dom.emojiBtn && dom.emojiPicker) {
    dom.emojiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.emojiPicker.classList.toggle('hidden');
    });

    dom.emojiPicker.querySelectorAll('span').forEach(sp => {
      sp.addEventListener('click', () => {
        dom.messageInput.value += sp.textContent;
        dom.messageInput.focus();
        dom.sendBtn.classList.remove('hidden');
        dom.audioBtn.classList.add('hidden');
      });
    });
  }

  if (dom.messageInput) {
    dom.messageInput.addEventListener('input', () => {
      const hasText = dom.messageInput.value.trim().length > 0;
      dom.sendBtn.classList.toggle('hidden', !hasText);
      dom.audioBtn.classList.toggle('hidden', hasText);
    });

    dom.messageInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
  }

  if (dom.sendBtn) dom.sendBtn.addEventListener('click', sendMessage);

  function sendMessage() {
    const text = dom.messageInput.value.trim();
    if (!text || !state.activeChat) return;

    const channelKey = getChannelKey(state.activeChat);
    const messages = JSON.parse(localStorage.getItem(channelKey)) || [];

    const newMsg = {
      id: Date.now(),
      sender: state.currentUser.email,
      kind: 'text',
      content: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    messages.push(newMsg);
    localStorage.setItem(channelKey, JSON.stringify(messages));

    dom.messageInput.value = '';
    dom.sendBtn.classList.add('hidden');
    dom.audioBtn.classList.remove('hidden');
    renderMessages();
  }

  // ==========================================
  // GRAVAÇÃO DE ÁUDIO REAL
  // ==========================================
  if (dom.audioBtn) {
    dom.audioBtn.addEventListener('click', async () => {
      if (!state.activeChat) {
        alert('Selecione uma conversa para enviar áudio.');
        return;
      }

      if (!state.isRecording) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          state.mediaRecorder = new MediaRecorder(stream);
          state.audioChunks = [];

          state.mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) state.audioChunks.push(e.data);
          };

          state.mediaRecorder.onstop = () => {
            const audioBlob = new Blob(state.audioChunks, { type: 'audio/webm' });
            const reader = new FileReader();

            reader.onloadend = () => {
              const base64Audio = reader.result;
              const channelKey = getChannelKey(state.activeChat);
              const messages = JSON.parse(localStorage.getItem(channelKey)) || [];

              messages.push({
                id: Date.now(),
                sender: state.currentUser.email,
                kind: 'audio',
                content: base64Audio,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              });

              localStorage.setItem(channelKey, JSON.stringify(messages));
              renderMessages();
            };

            reader.readAsDataURL(audioBlob);
            stream.getTracks().forEach(track => track.stop());
          };

          state.mediaRecorder.start();
          state.isRecording = true;

          dom.audioBtn.style.color = 'var(--danger-color)';
          if (dom.recordingTimer) {
            dom.recordingTimer.classList.remove('hidden');
            state.recordingSeconds = 0;
            dom.recordingTimer.textContent = '00:00';
            state.recordingTimerInterval = setInterval(() => {
              state.recordingSeconds++;
              const mins = String(Math.floor(state.recordingSeconds / 60)).padStart(2, '0');
              const secs = String(state.recordingSeconds % 60).padStart(2, '0');
              dom.recordingTimer.textContent = `${mins}:${secs}`;
            }, 1000);
          }
        } catch (err) {
          alert('Permissão de microfone negada ou indisponível.');
        }
      } else {
        state.isRecording = false;
        if (state.mediaRecorder) state.mediaRecorder.stop();

        dom.audioBtn.style.color = '';
        if (dom.recordingTimer) {
          dom.recordingTimer.classList.add('hidden');
          clearInterval(state.recordingTimerInterval);
        }
      }
    });
  }

  document.addEventListener('click', (e) => {
    if (dom.themeDropdown && !dom.themeDropdown.contains(e.target) && e.target !== dom.btnThemeToggle) {
      dom.themeDropdown.classList.add('hidden');
    }
    if (dom.emojiPicker && !dom.emojiPicker.contains(e.target) && e.target !== dom.emojiBtn) {
      dom.emojiPicker.classList.add('hidden');
    }
    if (dom.chatOptionsMenu && !dom.chatOptionsMenu.contains(e.target) && e.target !== dom.chatMenuBtn) {
      dom.chatOptionsMenu.classList.add('hidden');
    }
  });

  // ==========================================
  // CHAMADAS DE VÍDEO E VOZ VIA PEERJS
  // ==========================================
  async function startCall(isVideo) {
    if (!state.activeChat) {
      alert('Selecione uma conversa primeiro.');
      return;
    }

    const targetPeerId = state.activeChat.callId ? state.activeChat.callId.replace('-', '').toLowerCase() : '';

    if (dom.callContactName) dom.callContactName.textContent = `${state.activeChat.name} (${state.activeChat.callId || 'ZF-000000'})`;
    if (dom.callStatus) dom.callStatus.textContent = isVideo ? 'A chamar (Vídeo)...' : 'A chamar (Voz)...';

    state.isMicMuted = false;
    state.isCamOff = false;

    toggleModal(dom.callModal, true);

    try {
      state.localStream = await navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true });
      if (dom.localVideo) dom.localVideo.srcObject = state.localStream;

      if (state.peer && targetPeerId) {
        const call = state.peer.call(targetPeerId, state.localStream);
        state.currentCall = call;

        call.on('stream', (remoteStream) => {
          if (dom.remoteVideo) dom.remoteVideo.srcObject = remoteStream;
          if (dom.callStatus) dom.callStatus.textContent = 'Em chamada • Conectado';
        });

        call.on('close', () => stopCall());
      }
    } catch (err) {
      alert('Não foi possível aceder à câmara ou microfone.');
      stopCall();
    }
  }

  function stopCall() {
    if (state.currentCall) {
      state.currentCall.close();
      state.currentCall = null;
    }
    if (state.localStream) {
      state.localStream.getTracks().forEach(track => track.stop());
      state.localStream = null;
    }
    if (dom.localVideo) dom.localVideo.srcObject = null;
    if (dom.remoteVideo) dom.remoteVideo.srcObject = null;

    toggleModal(dom.callModal, false);
  }

  if (dom.btnVoiceCall) dom.btnVoiceCall.addEventListener('click', () => startCall(false));
  if (dom.btnVideoCall) dom.btnVideoCall.addEventListener('click', () => startCall(true));
  if (dom.callEndBtn) dom.callEndBtn.addEventListener('click', stopCall);

  if (dom.callToggleMic) {
    dom.callToggleMic.addEventListener('click', () => {
      state.isMicMuted = !state.isMicMuted;
      if (state.localStream) {
        state.localStream.getAudioTracks().forEach(t => t.enabled = !state.isMicMuted);
      }
      dom.callToggleMic.style.color = state.isMicMuted ? 'var(--danger-color)' : '';
    });
  }

  if (dom.callToggleCam) {
    dom.callToggleCam.addEventListener('click', () => {
      state.isCamOff = !state.isCamOff;
      if (state.localStream) {
        state.localStream.getVideoTracks().forEach(t => t.enabled = !state.isCamOff);
      }
      dom.callToggleCam.style.color = state.isCamOff ? 'var(--danger-color)' : '';
    });
  }

  renderUserProfile();
  renderContactsList();
});