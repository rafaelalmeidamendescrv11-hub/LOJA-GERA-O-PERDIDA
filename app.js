const products = [
  { id:1, name:"Camisa Geração Escolhida", price:79.90, img:"camisageraçao.png", desc:"Algodão leve e confortável." },
  { id:2, name:"Camisa Sette", price:99.90, img:"camisasette.jpg", desc:"Camisa do Coroinha mais Sette da Paroquia" }
];

// carrinho: array de {id, qty}
let cart = [];

function saveCart(){ localStorage.setItem('cart', JSON.stringify(cart)); }
function loadCart(){ cart = JSON.parse(localStorage.getItem('cart')||'[]'); }
function cartCount(){ return cart.reduce((s,i)=>s+i.qty,0); }
function cartTotal(){ return cart.reduce((s,i)=>{const p=products.find(x=>x.id===i.id); return s + (p ? p.price * i.qty : 0);},0); }

function addToCart(id, qty=1){
  const item = cart.find(i=>i.id===id);
  if(item) item.qty += qty; else cart.push({id,qty});
  saveCart(); renderCart();
}

function removeFromCart(id){
  cart = cart.filter(i=>i.id!==id);
  saveCart(); renderCart();
}

function changeQty(id, qty){
  const it = cart.find(i=>i.id===id);
  if(!it) return;
  it.qty = Math.max(1, qty);
  saveCart(); renderCart();
}

function renderCart(){
  const wrap = document.getElementById('cart-items');
  const countEl = document.getElementById('cart-count');
  const totalEl = document.getElementById('cart-total');
  wrap.innerHTML = '';
  if(cart.length===0){ wrap.innerHTML = '<p>Seu carrinho está vazio.</p>'; }
  else {
    cart.forEach(ci=>{
      const p = products.find(x=>x.id===ci.id);
      const div = document.createElement('div');
      div.className = 'cart-item';
      div.innerHTML = `
        <img src="${p.img}" alt="${p.name}">
        <div class="ci-body">
          <div class="ci-name">${p.name}</div>
          <div class="ci-controls">
            <input type="number" min="1" value="${ci.qty}" data-id="${ci.id}" class="ci-qty">
            <button class="ci-remove" data-id="${ci.id}">Remover</button>
          </div>
        </div>
        <div class="ci-price">R$ ${(p.price*ci.qty).toFixed(2).replace('.',',')}</div>
      `;
      wrap.appendChild(div);
    });
  }
  countEl.textContent = cartCount();
  totalEl.textContent = `R$ ${cartTotal().toFixed(2).replace('.',',')}`;
}

function toggleCart(open){
  const panel = document.getElementById('cart-panel');
  panel.setAttribute('aria-hidden', open ? 'false' : 'true');
  panel.classList.toggle('open', open);
}

function $(sel){return document.querySelector(sel)}
function createCard(p){
  const el = document.createElement('div');
  el.className = 'card';
  el.innerHTML = `
    <img src="${p.img}" alt="${p.name}">
    <h3>${p.name}</h3>
    <div class="desc">${p.desc}</div>
    <div class="price">R$ ${p.price.toFixed(2).replace('.',',')}</div>
    <div class="actions">
      <button class="btn" data-action="details" data-id="${p.id}">Detalhes</button>
      <button class="btn primary" data-action="buy" data-id="${p.id}">Comprar</button>
    </div>
  `;
  return el;
}

function initProducts(){
  const grid = $('#product-grid');
  products.forEach(p => grid.appendChild(createCard(p)));
  grid.addEventListener('click', e=>{
    const btn = e.target.closest('button');
    if(!btn) return;
    const id = Number(btn.dataset.id);
    const p = products.find(x=>x.id===id);
    if(btn.dataset.action === 'buy'){
      addToCart(id,1);
      // breve feedback
      const countEl = document.getElementById('cart-count');
      countEl.classList.add('pulse');
      setTimeout(()=>countEl.classList.remove('pulse'),300);
    } else if(btn.dataset.action === 'details'){
      alert(`${p.name}\n\n${p.desc}\n\nPreço: R$ ${p.price.toFixed(2).replace('.',',')}`);
    }
  });
}

function initNav(){
  document.querySelectorAll('.nav-btn').forEach(btn=>{
    btn.addEventListener('click', ()=> {
      const target = document.getElementById(btn.dataset.target);
      if(target) target.scrollIntoView({behavior:'smooth',block:'start'});
      // close mobile nav after selection (if open)
      const nav = document.querySelector('.nav');
      if(nav && nav.classList.contains('show')) nav.classList.remove('show');
    });
  });
  // hamburger toggle for mobile
  const hb = document.getElementById('hamburger');
  if(hb){
    hb.addEventListener('click', ()=> {
      const nav = document.querySelector('.nav');
      if(nav) nav.classList.toggle('show');
    });
  }
  // mobile nav cart link opens cart panel (same behavior as desktop cart)
  const mobileCartLink = document.getElementById('mobile-cart-link');
  if(mobileCartLink){
    mobileCartLink.addEventListener('click', ()=> {
      toggleCart(true);
      // close mobile nav after opening cart
      const nav = document.querySelector('.nav');
      if(nav && nav.classList.contains('show')) nav.classList.remove('show');
    });
  }
  // cart interactions
  document.getElementById('cart-btn').addEventListener('click', ()=> toggleCart(true));
  document.getElementById('cart-close').addEventListener('click', ()=> toggleCart(false));
  document.getElementById('checkout-btn').addEventListener('click', ()=> {
    if(cart.length===0){ alert('Seu carrinho está vazio.'); return; }
    // require logged in user before allowing checkout
    const profile = JSON.parse(localStorage.getItem('profile')||'null');
    if(!profile || !profile.name){
      alert('Por favor faça login ou crie uma conta antes de finalizar a compra.');
      const modal = document.getElementById('login-modal');
      modal.setAttribute('aria-hidden','false');
      loginSetMode('register'); // encourage account creation
      return;
    }
    // open checkout modal
    document.getElementById('checkout-modal').setAttribute('aria-hidden','false');
  });
  // checkout modal handlers
  document.getElementById('checkout-cancel').addEventListener('click', ()=> document.getElementById('checkout-modal').setAttribute('aria-hidden','true'));
  document.getElementById('checkout-back').addEventListener('click', ()=> document.getElementById('checkout-modal').setAttribute('aria-hidden','true'));
  document.getElementById('checkout-form').addEventListener('submit', (e)=>{
    e.preventDefault();
    const f = e.target;

    // if payment section hidden, reveal payment choices instead of finalizing immediately
    const paymentSection = document.getElementById('payment-section');
    if(paymentSection.style.display === 'none'){
      if(!f.checkValidity()) { f.reportValidity(); return; }
      paymentSection.style.display = '';
      // set up payment UI listeners (only once)
      const radios = f.querySelectorAll('input[name="paymentMethod"]');
      radios.forEach(r=>{
        r.addEventListener('change', ()=> {
          const card = document.getElementById('card-fields');
          const pix = document.getElementById('pix-instructions');
          const boleto = document.getElementById('boleto-instructions');
          card.style.display = r.value === 'card' ? '' : 'none';
          pix.style.display = r.value === 'pix' ? '' : 'none';
          boleto.style.display = r.value === 'boleto' ? '' : 'none';
        });
      });
      // focus first payment option
      if(radios.length) radios[0].focus();
      return;
    }

    // payment section visible: validate payment selection
    const method = f.paymentMethod && f.paymentMethod.value;
    if(!method){ alert('Selecione uma forma de pagamento.'); return; }

    // simple validation for card fields when card chosen
    if(method === 'card'){
      if(!f.cardNumber.value.trim() || !f.cardExpiry.value.trim() || !f.cardCVC.value.trim() || !f.cardHolder.value.trim()){
        alert('Preencha os dados do cartão.');
        return;
      }
      // rudimentary format check (non-blocking)
      if(!/^\d{12,19}$/.test(f.cardNumber.value.replace(/\s+/g,''))){
        if(!confirm('Número de cartão parece inválido. Deseja continuar para fins de demonstração?')) return;
      }
    }

    // simulate payment processing (instant for demo)
    // build invoice as before
    const orderId = 'NF-' + Date.now();
    const date = new Date();
    const buyer = {
      name: f.name.value,
      email: f.email.value,
      phone: f.phone.value,
      address: f.address.value,
      city: f.city.value
    };
    const items = cart.map(ci=>{
      const p = products.find(x=>x.id===ci.id);
      return {qty:ci.qty, name:p.name, unit:p.price, subtotal: p.price*ci.qty, id: p.id};
    });
    const total = cartTotal();
    const invoiceEl = document.getElementById('invoice-content');
    invoiceEl.innerHTML = `
      <div><strong>Pedido:</strong> ${orderId}</div>
      <div><strong>Data:</strong> ${date.toLocaleString()}</div>
      <hr>
      <div><strong>Cliente:</strong> ${buyer.name}</div>
      <div>${buyer.address} — ${buyer.city}</div>
      <div>Email: ${buyer.email} • Tel: ${buyer.phone}</div>
      <hr>
      <div style="margin-top:8px">
        <strong>Itens:</strong>
        <div style="margin-top:8px;display:flex;flex-direction:column;gap:8px">
          ${items.map(it=>`<div style="display:flex;justify-content:space-between;gap:12px">
            <div style="flex:1">${it.name}</div>
            <div style="width:64px;text-align:right">x${it.qty}</div>
            <div style="width:90px;text-align:right">${formatBRL(it.unit)}</div>
            <div style="width:90px;text-align:right">${formatBRL(it.subtotal)}</div>
          </div>`).join('')}
        </div>
      </div>
      <hr>
      <div style="display:flex;justify-content:space-between;font-weight:700;margin-top:10px">
        <div>Total</div>
        <div>${formatBRL(total)}</div>
      </div>
      <div style="margin-top:10px"><strong>Pagamento:</strong> ${method.toUpperCase()}</div>
      ${method === 'card' ? `<div style="font-size:13px;color:var(--muted);margin-top:6px">Cartão: **** **** **** ${f.cardNumber.value.trim().slice(-4)} • Titular: ${f.cardHolder.value.trim()}</div>` : ''}
      ${method === 'pix' ? `<div style="font-size:13px;color:var(--muted);margin-top:6px">PIX (código demonstrativo): PIX-DEMO-${Date.now()}</div>` : ''}
      ${method === 'boleto' ? `<div style="font-size:13px;color:var(--muted);margin-top:6px">Boleto gerado (demonstrativo) — código: BOLETO-${Date.now()}</div>` : ''}
      <p style="margin-top:12px;color:var(--muted)">Esta é uma nota fiscal simplificada gerada para fins de demonstração.</p>
    `;
    // ensure emit button state reset for new invoice
    const emitBtn = document.getElementById('invoice-emit');
    emitBtn.disabled = false;
    emitBtn.textContent = 'Emitir nota fiscal';
    // show invoice modal, clear cart
    document.getElementById('checkout-modal').setAttribute('aria-hidden','true');
    document.getElementById('invoice-modal').setAttribute('aria-hidden','false');
    // persist order/transaction for admin view (include payment method)
    const orders = JSON.parse(localStorage.getItem('orders')||'[]');
    orders.push({orderId, date: date.toISOString(), buyer, items, total, payment: method});
    localStorage.setItem('orders', JSON.stringify(orders));
    cart = []; saveCart(); renderCart();
    f.reset();
    // hide payment UI back to initial state for next checkout
    document.getElementById('payment-section').style.display = 'none';
  });
  document.getElementById('cart-items').addEventListener('click', e=>{
    if(e.target.classList.contains('ci-remove')) removeFromCart(Number(e.target.dataset.id));
  });
  document.getElementById('cart-items').addEventListener('change', e=>{
    if(e.target.classList.contains('ci-qty')){
      changeQty(Number(e.target.dataset.id), Number(e.target.value));
    }
  });
  // login modal handlers
  document.getElementById('login-btn').addEventListener('click', ()=> {
    const profile = JSON.parse(localStorage.getItem('profile')||sessionStorage.getItem('profile')||'null');
    if(profile && profile.name){
      // logout when clicking the name
      localStorage.removeItem('profile');
      sessionStorage.removeItem('profile');
      updateAuthUI();
      alert('Você saiu da conta.');
      return;
    }
    const modal = document.getElementById('login-modal');
    modal.setAttribute('aria-hidden','false');
    // ensure default mode = login
    loginSetMode('login');
  });
  document.getElementById('login-close').addEventListener('click', ()=> {
    document.getElementById('login-modal').setAttribute('aria-hidden','true');
  });
  document.getElementById('login-cancel').addEventListener('click', ()=> {
    document.getElementById('login-modal').setAttribute('aria-hidden','true');
  });
  // toggle create account button
  document.getElementById('create-account-btn').addEventListener('click', ()=> {
    const modal = document.getElementById('login-modal');
    const mode = modal.dataset.mode === 'register' ? 'login' : 'register';
    loginSetMode(mode);
  });
  // handle login / create account submit
  document.getElementById('login-form').addEventListener('submit', (e)=> {
    e.preventDefault();
    const f = e.target;
    if(!f.checkValidity()){ f.reportValidity(); return; }
    const modal = document.getElementById('login-modal');
    const mode = modal.dataset.mode || 'login';
    const accounts = JSON.parse(localStorage.getItem('accounts')||'[]');
    const stay = !!f.stayLogged && f.stayLogged.checked;

    // admin quick-access: show admin panel when exact credentials provided
    const enteredEmail = (f.loginEmail && f.loginEmail.value || '').trim();
    const enteredPass = (f.loginPassword && f.loginPassword.value || '');
    if(enteredEmail === 'admin@gmail.com' && enteredPass === 'geração25'){
      // populate admin modal with accounts
      const adminContent = document.getElementById('admin-content');
      let html = '';
      if(accounts.length === 0) html += '<p>Nenhum usuário cadastrado.</p>';
      else {
        html += '<h4>Usuários cadastrados</h4>';
        html += accounts.map((a,idx)=>`
          <div style="padding:8px;border-bottom:1px solid #f2f2f2" data-email="${a.email}">
            <div style="font-weight:700">${idx+1}. ${a.name || '(sem nome)'} — ${a.email}</div>
            <div style="color:var(--muted);font-size:13px;margin-top:6px">
              Tel: ${a.phone||'—'} • Endereço: ${a.address||'—'} • Cidade: ${a.city||'—'}
            </div>
            <div style="color:#c33;font-size:13px;margin-top:6px"><strong>Senha (admin view):</strong> ${a.password || '(não informada)'}</div>
            <div style="margin-top:8px;display:flex;gap:8px">
              <button class="btn admin-edit" data-email="${a.email}">Editar</button>
              <button class="btn" style="background:#fff;border:1px solid #e6e6e6;color:#c33" data-email="${a.email}" data-action="delete">Excluir</button>
            </div>
          </div>
        `).join('');
      }
      // append transactions/orders
      const orders = JSON.parse(localStorage.getItem('orders')||'[]');
      if(orders.length === 0){
        html += '<h4 style="margin-top:12px">Transações</h4><p>Nenhuma transação registrada.</p>';
      } else {
        html += '<h4 style="margin-top:12px">Transações (orders)</h4>';
        html += orders.map((o,idx)=>`
          <div style="padding:8px;border-bottom:1px solid #f2f2f2">
            <div style="font-weight:700">${idx+1}. ${o.orderId} — ${new Date(o.date).toLocaleString()}</div>
            <div style="font-size:13px;color:var(--muted);margin-top:6px">
              Cliente: ${o.buyer.name} • ${o.buyer.email} • Tel: ${o.buyer.phone}
            </div>
            <div style="margin-top:8px;font-size:13px">
              ${o.items.map(it=>`<div style="display:flex;justify-content:space-between"><div>${it.name} (id:${it.id}) x${it.qty}</div><div>${formatBRL(it.subtotal)}</div></div>`).join('')}
            </div>
            <div style="margin-top:8px;font-weight:700">Total: ${formatBRL(o.total)}</div>
          </div>
        `).join('');
      }
      adminContent.innerHTML = html;
      document.getElementById('login-modal').setAttribute('aria-hidden','true');
      document.getElementById('admin-modal').setAttribute('aria-hidden','false');
      f.reset();
      return;
    }

    if(mode === 'register'){
      const profile = {
        name: f.fullName.value.trim(),
        email: f.loginEmail.value.trim(),
        phone: f.loginPhone.value.trim(),
        address: f.loginAddress.value.trim(),
        city: f.loginCity.value.trim()
      };
      // capture password at registration (stored for admin view only)
      profile.password = f.loginPassword ? f.loginPassword.value : '';
      if(!profile.name){ alert('Por favor informe o nome completo.'); return; }
      const exists = accounts.find(a=>a.email === profile.email);
      if(exists){ alert('Já existe uma conta com este email.'); return; }
      accounts.push(profile);
      localStorage.setItem('accounts', JSON.stringify(accounts));
      // persist according to "Manter conectado"
      if(stay) { localStorage.setItem('profile', JSON.stringify(profile)); sessionStorage.removeItem('profile'); }
      else { sessionStorage.setItem('profile', JSON.stringify(profile)); localStorage.removeItem('profile'); }
      document.getElementById('login-modal').setAttribute('aria-hidden','true');
      alert(`Conta criada com sucesso. Bem-vindo(a), ${profile.name}`);
      updateAuthUI();
    } else {
      // login uses only email (and password field presence for UX) — must exist in accounts
      const email = f.loginEmail.value.trim();
      const found = accounts.find(a=>a.email === email);
      if(!found){
        alert('Cadastro não realizado');
        return;
      }
      if(stay) { localStorage.setItem('profile', JSON.stringify(found)); sessionStorage.removeItem('profile'); }
      else { sessionStorage.setItem('profile', JSON.stringify(found)); localStorage.removeItem('profile'); }
      document.getElementById('login-modal').setAttribute('aria-hidden','true');
      alert(`Bem-vindo(a), ${found.name.split(/\s+/)[0]}`);
      updateAuthUI();
    }
    f.reset();
    loginSetMode('login');
  });

  // add handlers for admin edit/delete (place near other global handlers, e.g., after admin-close listener)
  const adminContentEl = document.getElementById('admin-content');
  adminContentEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if(!btn) return;
    const email = btn.dataset.email;
    const action = btn.dataset.action || (btn.classList.contains('admin-edit') ? 'edit' : '');
    if(action === 'delete'){
      if(!confirm('Excluir esta conta permanentemente?')) return;
      let accounts = JSON.parse(localStorage.getItem('accounts')||'[]');
      accounts = accounts.filter(a => a.email !== email);
      localStorage.setItem('accounts', JSON.stringify(accounts));
      // refresh admin panel
      btn.closest('[data-email]').remove();
      updateAuthUI();
      alert('Conta excluída.');
      return;
    }
    if(action === 'edit'){
      // replace user block with editable form
      const block = btn.closest('[data-email]');
      const accounts = JSON.parse(localStorage.getItem('accounts')||'[]');
      const user = accounts.find(a => a.email === email);
      if(!user) { alert('Usuário não encontrado'); return; }
      block.innerHTML = `
        <form class="admin-edit-form" data-original="${user.email}">
          <div style="display:flex;flex-direction:column;gap:6px">
            <input name="name" value="${escapeHtml(user.name||'')}" placeholder="Nome completo" style="padding:8px;border:1px solid #eee;border-radius:6px">
            <input name="email" value="${escapeHtml(user.email||'')}" placeholder="Email" style="padding:8px;border:1px solid #eee;border-radius:6px">
            <input name="phone" value="${escapeHtml(user.phone||'')}" placeholder="Telefone" style="padding:8px;border:1px solid #eee;border-radius:6px">
            <input name="address" value="${escapeHtml(user.address||'')}" placeholder="Endereço" style="padding:8px;border:1px solid #eee;border-radius:6px">
            <input name="city" value="${escapeHtml(user.city||'')}" placeholder="Cidade" style="padding:8px;border:1px solid #eee;border-radius:6px">
            <input name="password" value="${escapeHtml(user.password||'')}" placeholder="Senha (visível ao admin)" style="padding:8px;border:1px solid #eee;border-radius:6px">
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
              <button type="button" class="btn admin-save">Salvar</button>
              <button type="button" class="btn" style="background:#fff;border:1px solid #e6e6e6" class="admin-cancel">Cancelar</button>
            </div>
          </div>
        </form>
      `;
    }
  });

  // handle save / cancel inside admin content (same listener area or separate for clarity)
  adminContentEl.addEventListener('click', (e) => {
    const saveBtn = e.target.closest('.admin-save');
    if(saveBtn){
      const form = saveBtn.closest('.admin-edit-form');
      const orig = form.dataset.original;
      const formData = new FormData(form);
      const updated = {
        name: formData.get('name').trim(),
        email: formData.get('email').trim(),
        phone: formData.get('phone').trim(),
        address: formData.get('address').trim(),
        city: formData.get('city').trim(),
        password: formData.get('password') || ''
      };
      let accounts = JSON.parse(localStorage.getItem('accounts')||'[]');
      // prevent duplicate email collision (unless same original)
      const conflict = accounts.find(a=>a.email === updated.email && a.email !== orig);
      if(conflict){ alert('Já existe outra conta com este email.'); return; }
      // replace or update
      accounts = accounts.map(a => a.email === orig ? updated : a);
      localStorage.setItem('accounts', JSON.stringify(accounts));
      // refresh admin view by re-triggering admin panel open (simple approach)
      alert('Conta atualizada.');
      document.getElementById('admin-close').click();
      // re-open admin panel to reflect changes
      document.getElementById('admin-modal').setAttribute('aria-hidden','false');
      return;
    }
    const cancelBtn = e.target.closest('.admin-cancel');
    if(cancelBtn){
      // simply reload admin panel to restore original display
      document.getElementById('admin-close').click();
      document.getElementById('admin-modal').setAttribute('aria-hidden','false');
      return;
    }
  });

  // small helper used by edit form to escape HTML values
  function escapeHtml(str){
    return (str||'').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }
}

function setYear(){ document.getElementById('year').textContent = new Date().getFullYear(); }

// new: update login button label based on stored profile
function updateAuthUI(){
  const btn = document.getElementById('login-btn');
  const adminBtn = document.getElementById('admin-panel-btn');
  const profile = JSON.parse(localStorage.getItem('profile')||sessionStorage.getItem('profile')||'null');
  if(profile && profile.name){
    const first = profile.name.trim().split(/\s+/)[0];
    btn.textContent = first;
    // show admin panel button only for admin email
    if(profile.email && profile.email.toLowerCase() === 'admin@gmail.com'){
      adminBtn.style.display = 'inline-flex';
    } else {
      adminBtn.style.display = 'none';
    }
  } else {
    btn.textContent = 'Entrar';
    if(adminBtn) adminBtn.style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', ()=>{
  loadCart();
  initProducts();
  initNav();
  renderCart();
  setYear();
  updateAuthUI(); // reflect stored profile on load
});

function formatBRL(v){ return `R$ ${v.toFixed(2).replace('.',',')}`; }

// invoice modal handlers
document.getElementById('invoice-close').addEventListener('click', ()=> document.getElementById('invoice-modal').setAttribute('aria-hidden','true'));

// emit button handler
document.getElementById('invoice-emit').addEventListener('click', ()=>{
  const invoiceEl = document.getElementById('invoice-content');
  const emitDate = new Date();
  const issuedBlock = document.createElement('div');
  issuedBlock.style.marginTop = '12px';
  issuedBlock.innerHTML = `
    <hr>
    <div><strong>Nota emitida:</strong> NF-Emitida</div>
    <div><strong>Data de emissão:</strong> ${emitDate.toLocaleString()}</div>
    <div><strong>Emitente:</strong> Loja de Camisas • CNPJ: 00.000.000/0000-00</div>
  `;
  invoiceEl.appendChild(issuedBlock);
  const btn = document.getElementById('invoice-emit');
  btn.disabled = true;
  btn.textContent = 'Emitida';

  // create downloadable HTML file from invoice content
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Nota Fiscal</title>
  <style>body{font-family:Arial,Helvetica,sans-serif;color:#111;padding:18px}hr{border:none;border-top:1px solid #eee;margin:12px 0}</style>
  </head><body>${invoiceEl.innerHTML}</body></html>`;
  const blob = new Blob([html], {type:'text/html'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nota_fiscal_${Date.now()}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 2000);
});

// helper to switch modal mode
function loginSetMode(mode){
  const modal = document.getElementById('login-modal');
  const heading = modal.querySelector('.modal-header h3');
  const submit = document.getElementById('login-submit');
  const toggleBtn = document.getElementById('create-account-btn');
  const regBlock = modal.querySelector('.register-only');
  modal.dataset.mode = mode;
  if(mode === 'register'){
    heading.textContent = 'Criar nova conta';
    submit.textContent = 'Criar conta';
    toggleBtn.textContent = 'Já tenho conta';
    if(regBlock){ regBlock.style.display = ''; regBlock.setAttribute('aria-hidden','false'); }
  } else {
    heading.textContent = 'Entrar / Informações do usuário';
    submit.textContent = 'Salvar e entrar';
    toggleBtn.textContent = 'Criar nova conta';
    if(regBlock){ regBlock.style.display = 'none'; regBlock.setAttribute('aria-hidden','true'); }
  }
}

// admin modal close handler
document.getElementById('admin-close').addEventListener('click', ()=> {
  document.getElementById('admin-modal').setAttribute('aria-hidden','true');
});

// add admin panel button handler (open admin modal)
document.addEventListener('DOMContentLoaded', ()=>{
  const adminPanelBtn = document.getElementById('admin-panel-btn');
  if(adminPanelBtn){
    adminPanelBtn.addEventListener('click', ()=>{
      // ensure fresh admin view by reusing admin login flow (if needed)
      const accounts = JSON.parse(localStorage.getItem('accounts')||'[]');
      const adminContent = document.getElementById('admin-content');
      // reuse same rendering used for admin quick-access
      let html = '';
      if(accounts.length === 0) html += '<p>Nenhum usuário cadastrado.</p>';
      else {
        html += '<h4>Usuários cadastrados</h4>';
        html += accounts.map((a,idx)=>`
          <div style="padding:8px;border-bottom:1px solid #f2f2f2" data-email="${a.email}">
            <div style="font-weight:700">${idx+1}. ${a.name || '(sem nome)'} — ${a.email}</div>
            <div style="color:var(--muted);font-size:13px;margin-top:6px">
              Tel: ${a.phone||'—'} • Endereço: ${a.address||'—'} • Cidade: ${a.city||'—'}
            </div>
            <div style="color:#c33;font-size:13px;margin-top:6px"><strong>Senha (admin view):</strong> ${a.password || '(não informada)'}</div>
            <div style="margin-top:8px;display:flex;gap:8px">
              <button class="btn admin-edit" data-email="${a.email}">Editar</button>
              <button class="btn" style="background:#fff;border:1px solid #e6e6e6;color:#c33" data-email="${a.email}" data-action="delete">Excluir</button>
            </div>
          </div>
        `).join('');
      }
      const orders = JSON.parse(localStorage.getItem('orders')||'[]');
      if(orders.length === 0){
        html += '<h4 style="margin-top:12px">Transações</h4><p>Nenhuma transação registrada.</p>';
      } else {
        html += '<h4 style="margin-top:12px">Transações (orders)</h4>';
        html += orders.map((o,idx)=>`
          <div style="padding:8px;border-bottom:1px solid #f2f2f2">
            <div style="font-weight:700">${idx+1}. ${o.orderId} — ${new Date(o.date).toLocaleString()}</div>
            <div style="font-size:13px;color:var(--muted);margin-top:6px">
              Cliente: ${o.buyer.name} • ${o.buyer.email} • Tel: ${o.buyer.phone}
            </div>
            <div style="margin-top:8px;font-size:13px">
              ${o.items.map(it=>`<div style="display:flex;justify-content:space-between"><div>${it.name} (id:${it.id}) x${it.qty}</div><div>${formatBRL(it.subtotal)}</div></div>`).join('')}
            </div>
            <div style="margin-top:8px;font-weight:700">Total: ${formatBRL(o.total)}</div>
          </div>
        `).join('');
      }
      adminContent.innerHTML = html;
      document.getElementById('admin-modal').setAttribute('aria-hidden','false');
    });
  }
});