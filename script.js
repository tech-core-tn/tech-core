const db = firebase.database();
let cart = [];
let currentCategory = 'all';
let allProducts = [];

// 1. Sync Realtime mel Firebase
function init() {
    db.ref('products').on('value', (snapshot) => {
        const data = snapshot.val() || {};
        allProducts = Object.values(data);
        applyFilters(); 
    });
}

// 2. Display les cartes
function render(data) {
    const list = document.getElementById('product-list');
    if(data.length === 0) {
        list.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:var(--text-p);">Aucun produit disponible.</p>`;
        return;
    }
    list.innerHTML = data.map(p => `
        <div class="card" onclick="openP('${p.id}')">
            <img src="${p.img}">
            <h4>${p.name}</h4>
            <div class="price">${p.price} DT</div>
        </div>
    `).join('');
}

// 3. Modal details
function openP(id) {
    const p = allProducts.find(x => x.id == id);
    if(p) {
        document.getElementById('modalImg').src = p.img;
        document.getElementById('modalTitle').innerText = p.name;
        document.getElementById('modalPrice').innerText = p.price + " DT";
        document.getElementById('modalDesc').innerText = p.desc || "Pas de description.";
        
        document.getElementById('productModal').style.display = "block";
        document.body.style.overflow = "hidden";

        document.getElementById('addToCartBtn').onclick = () => { 
            cart.push(p); 
            updateUI(); 
            closeModal();
        };
    }
}

function closeModal() {
    document.getElementById('productModal').style.display = "none";
    document.body.style.overflow = "auto"; 
}

// 4. Interface Panier
function updateUI() {
    document.getElementById('cart-count').innerText = cart.length;
    let total = 0;
    document.getElementById('cartItems').innerHTML = cart.map((item, idx) => {
        let cleanPrice = String(item.price).replace(/\s/g, '').replace(',', '.');
        total += parseFloat(cleanPrice) || 0;
        return `<div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:0.9rem;">
                    <span>${item.name}</span>
                    <div>
                        <span style="color:var(--accent); margin-right:10px;">${item.price} DT</span>
                        <span onclick="removeFromCart(${idx})" style="color:#ff3333; cursor:pointer; font-weight:bold;">&times;</span>
                    </div>
                </div>`;
    }).join('');
    document.getElementById('totalPrice').innerText = total.toLocaleString();
}

function removeFromCart(idx) {
    cart.splice(idx, 1);
    updateUI();
}

function toggleCart() { document.getElementById('cartSidebar').classList.toggle('open'); }
function openCheckout() { if(cart.length > 0) document.getElementById('checkoutModal').style.display = "block"; }
function closeCheckout() { document.getElementById('checkoutModal').style.display = "none"; }

// 5. Checkout direct lel Firebase
document.getElementById('checkoutForm').onsubmit = (e) => {
    e.preventDefault();
    const oId = Date.now();
    const order = { 
        id: oId, 
        client: document.getElementById('cName').value, 
        phone: document.getElementById('cPhone').value, 
        address: document.getElementById('cAddress').value, 
        items: cart.map(i => ({name: i.name, price: i.price})), 
        total: document.getElementById('totalPrice').innerText, 
        date: new Date().toLocaleString() 
    };

    db.ref('orders/' + oId).set(order).then(() => {
        alert("Commande envoyée avec succès !");
        cart = []; updateUI(); closeCheckout(); toggleCart();
    }).catch(err => alert("Erreur: " + err.message));
};

// 6. Filter & Search
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelector('.filter-btn.active').classList.remove('active');
        btn.classList.add('active');
        currentCategory = btn.dataset.cat;
        document.getElementById('search-bar').value = '';
        applyFilters();
    };
});

document.getElementById('search-bar').oninput = () => {
    applyFilters();
};

function applyFilters() {
    const query = document.getElementById('search-bar').value.toLowerCase().trim();
    
    const filtered = allProducts.filter(p => {
        const matchCategory = (currentCategory === 'all' || p.category === currentCategory);
        const matchSearch = p.name.toLowerCase().includes(query) || (p.desc && p.desc.toLowerCase().includes(query));
        return matchCategory && matchSearch;
    });
    
    render(filtered);
}

init();