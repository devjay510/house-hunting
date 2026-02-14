/*
 * ListingManager v1
 * - Renders listings from localStorage (or sample data)
 * - Supports posting new listings (image URLs comma-separated)
 * - View Details modal with media gallery (images + video), map via Leaflet
 * - Contact actions: Call and WhatsApp
 *
 * Toggle:
 * - Set ENABLE_JS_LISTINGS to false to completely disable JavaScript-driven listings on page load.
 */

// Toggle JS-driven listings globally. Set to true to enable, false to disable.
const ENABLE_JS_LISTINGS = true;

// NOTE: Deletion and editing of JS listings is handled via the separate admin dashboard
// (`admin.html` + `admin.js`). This page no longer contains client-side admin unlock logic.

class ListingManager {
	constructor() {
		// Storage key used for JS-created listings (localStorage)
		// - To clear all JS listings manually: open DevTools → Application → Local Storage and remove this key.
		// - JS listings are rendered into the DOM after static cards; static cards in this file remain unchanged.
		this.STORAGE_KEY = 'hh_listings_v1';
		this.listingsContainer = document.getElementById('listings');
		this.filterSelect = document.getElementById('filter');
		this.form = document.getElementById('addListing');

		this.map = null;
		this.mapMarker = null;

		this.defaultImage = 'images/dillon-kydd-2keCPb73aQY-unsplash.jpg';
		this.defaultPhone = '0769127791';

		// If JS-driven listings are disabled, do NOT clear static HTML so manually-edited grids remain.
		if (typeof ENABLE_JS_LISTINGS !== 'undefined' && !ENABLE_JS_LISTINGS) {
			// Remove saved JS listings to avoid accidental re-population, but preserve any static markup.
			try { localStorage.removeItem(this.STORAGE_KEY); } catch (e) {}
			// Disable the JS filter so it doesn't hide or alter static listings
			if (this.filterSelect) this.filterSelect.disabled = true;
			// Mark the document so styles or dev helpers can adapt if needed
			if (document && document.body) document.body.classList.add('js-listings-disabled');
			// Still attach modal listeners so static cards (with data-id) can open details if present
			this.attachEventListeners();
			return;
		}

		this.migrateStoredListings();
		// seed sample data (only if none saved) so JS-driven listings display without removing static HTML
		this.initializeSampleData();
		this.attachEventListeners();
		this.render();
	}

	/**
	 * Migrate any existing stored listings that reference Nairobi to Mtwapa.
	 * This avoids stale localStorage data showing the old location.
	 */
	migrateStoredListings() {
		const listings = this.getListings();
		if (!listings || !Array.isArray(listings)) return;
		let changed = false;
		for (const l of listings) {
			if (l && l.location && /nairobi/i.test(l.location)) {
				l.location = 'Mtwapa';
				// overwrite coordinates to Mtwapa to avoid stale Nairobi coords
				l.lat = 3.9965;
				l.lng = 39.7180;
				changed = true;
			}
			// ensure media array exists
			if (l && !Array.isArray(l.media)) {
				l.media = l.image ? [{ type: 'image', src: l.image }] : [];
				changed = true;
			}
		}
		if (changed) this.saveListings(listings);
	}

	initializeSampleData() {
		const sampleData = [
			{
				id: 'js-1',
				title: 'Cozy bedsitter near Mtwapa',
				type: 'bedsitter',
				price: 8000,
				description: 'Compact, secure compound',
				location: 'Mtwapa',
				lat: 3.9965,
				lng: 39.7180,
				media: [
					{ type: 'image', src: 'images/dillon-kydd-2keCPb73aQY-unsplash.jpg' },
					{ type: 'image', src: 'images/dillon-kydd-2keCPb73aQY-unsplash.jpg' }
				]
			},
			{
				id: 'js-2',
				title: 'Spacious single room',
				type: 'single',
				price: 12000,
				description: 'Bright room with balcony',
				location: 'Mtwapa',
				lat: 3.9950,
				lng: 39.7190,
				media: [{ type: 'image', src: 'images/dillon-kydd-2keCPb73aQY-unsplash.jpg' }]
			},
			{
				id: 'js-3',
				title: 'Modern 1 bedroom flat',
				type: 'one',
				price: 25000,
				description: 'Kitchenette, water included',
				location: 'Mtwapa',
				lat: 3.9970,
				lng: 39.7165,
				media: [{ type: 'image', src: 'images/dillon-kydd-2keCPb73aQY-unsplash.jpg' }]
			}
		];

		if (!this.getListings()) this.saveListings(sampleData);
	}

	generateId() { return Math.random().toString(36).slice(2, 9); }

	getListings() {
		const raw = localStorage.getItem(this.STORAGE_KEY);
		if (!raw) return null;
		try { return JSON.parse(raw); } catch (e) { console.error('Error parsing listings:', e); return null; }
	}

	saveListings(listings) { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(listings)); }

	formatCurrency(amount) { return amount ? 'KES ' + Number(amount).toLocaleString() : ''; }

	getTypeLabel(type) { const labels = { bedsitter: 'Bedsitter', single: 'Single room', one: '1 bedroom' }; return labels[type] || type; }

	escapeHtml(text) { const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }; return String(text || '').replace(/[&<>"']/g, ch => map[ch]); }


	createListingCard(listing) {
		let thumb = this.defaultImage;
		if (listing.media && listing.media.length) {
			const firstImg = listing.media.find(m => m.type === 'image');
			if (firstImg) thumb = firstImg.src;
		} else if (listing.image) thumb = listing.image;

		const imgHtml = `<img src="${this.escapeHtml(thumb)}" alt="${this.escapeHtml(listing.title)}" class="listing-thumb" data-id="${listing.id}">`;
		const typeLabel = this.getTypeLabel(listing.type);

		return `
			<article class="listing-card" data-id="${listing.id}" data-generated="true" data-type="${this.escapeHtml(listing.type)}">
				${imgHtml}
				<div class="card-content">
					<h3>${this.escapeHtml(listing.title)}</h3>
					<p class="muted">${typeLabel}</p>
					<p class="price"><strong>${this.formatCurrency(listing.price)}</strong></p>
					${listing.location ? `<p class="location">📍 ${this.escapeHtml(listing.location)}</p>` : ''}
					<div class="card-meta">
						<button class="btn-view-details" data-id="${listing.id}">View Details</button>

					</div>
				</div>
			</article>`;
	}

	render(filterType = 'all') {
		if (typeof ENABLE_JS_LISTINGS !== 'undefined' && !ENABLE_JS_LISTINGS) {
			// JS-driven listings are disabled; leave static HTML as-is
			return;
		}

		// Ensure a dedicated container for JS-generated listings exists
		let jsContainer = this.listingsContainer.querySelector('#js-listings');
		if (!jsContainer) {
			jsContainer = document.createElement('div');
			jsContainer.id = 'js-listings';
			jsContainer.className = 'listings-js';
			jsContainer.setAttribute('aria-live', 'polite');
			this.listingsContainer.appendChild(jsContainer);
		}

		// Filter static listings in-place (don't remove them)
		const staticCards = this.listingsContainer.querySelectorAll('.listing-card:not([data-generated])');
		staticCards.forEach(card => {
			const type = card.getAttribute('data-type') || '';
			if (filterType === 'all' || type === filterType) card.style.display = '';
			else card.style.display = 'none';
		});

		// Render dynamic (JS) listings inside jsContainer
		const listings = this.getListings() || [];
		const filtered = filterType === 'all' ? listings : listings.filter(l => l.type === filterType);
		if (filtered.length === 0) {
			jsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #999; padding: 20px;">No listings found.</p>';
			return;
		}
		jsContainer.innerHTML = filtered.map(l => this.createListingCard(l)).join('');
	}

	addListing(event) {
		event.preventDefault();
		const imageInput = document.getElementById('image').value.trim();
		let media = [];
		if (imageInput) {
			const parts = imageInput.split(',').map(s => s.trim()).filter(Boolean);
			media = parts.map(p => ({ type: p.match(/\.(mp4|webm|ogg)(\?.*)?$/i) ? 'video' : 'image', src: p }));
		}

		const newListing = {
			id: this.generateId(),
			title: document.getElementById('title').value.trim(),
			type: document.getElementById('type').value,
			price: Number(document.getElementById('price').value) || 0,
			description: document.getElementById('description').value.trim(),
			location: document.getElementById('location').value.trim(),
			media
		};

		const listings = this.getListings() || [];
		listings.unshift(newListing);
		this.saveListings(listings);

		this.form.reset();
		this.render(this.filterSelect.value);
		window.location.hash = '#listings';
	}

	/**
	 * Remove a listing (JS-managed) by id.
	 * - Removes from localStorage and re-renders the dynamic area.
	 * - Static listings (manually added in rooms.html) must be removed by editing the file.
	 */
	deleteListing(id) {
		const listings = this.getListings() || [];
		const idx = listings.findIndex(l => l.id === id);
		if (idx === -1) {
			alert('Listing not found or is a static listing. To remove static listings, edit rooms.html.');
			return;
		}
		listings.splice(idx, 1);
		this.saveListings(listings);
		this.render(this.filterSelect ? this.filterSelect.value : 'all');
	}
	attachEventListeners() {
		if (this.filterSelect) this.filterSelect.addEventListener('change', e => this.render(e.target.value));
		if (this.form) this.form.addEventListener('submit', e => this.addListing(e));
		this.setupModalListeners();
	}

	setupModalListeners() {
		const modal = document.getElementById('detailsModal');
		const closeBtn = document.querySelector('.modal-close');
		if (!modal || !closeBtn) return;

		closeBtn.addEventListener('click', () => { this.pauseModalMedia(); modal.classList.remove('show'); });
		window.addEventListener('click', ev => { if (ev.target === modal) { this.pauseModalMedia(); modal.classList.remove('show'); } });

		document.addEventListener('click', (event) => {
			const t = event.target;
			if (t.classList.contains('btn-view-details') || t.classList.contains('listing-thumb')) {
				const id = t.getAttribute('data-id');
				const listings = this.getListings() || [];
				const listing = listings.find(l => l.id === id) || this.findStaticListing(id);
				if (listing) this.openModal(listing);
			}
		});
	}

	findStaticListing(id) {
		const staticListings = {
			'1': { id: '1', title: 'Cozy bedsitter near Mtwapa', type: 'bedsitter', price: 8000, description: 'Compact, secure compound', location: 'Mtwapa', lat: 3.9965, lng: 39.7180, media: [
				{type:'image',src:this.defaultImage},
				{type:'image',src:'images/dillon-kydd-2keCPb73aQY-unsplash.jpg'},
				{type:'video',src:'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'}
			] },
			'2': { id: '2', title: 'Spacious single room', type: 'single', price: 12000, description: 'Bright room with balcony', location: 'Mtwapa', lat: 3.9950, lng: 39.7190, media: [
				{type:'image',src:this.defaultImage},
				{type:'image',src:'images/dillon-kydd-2keCPb73aQY-unsplash.jpg'}
			] },
			'3': { id: '3', title: 'Modern 1 bedroom flat', type: 'one', price: 25000, description: 'Kitchenette, water included', location: 'Mtwapa', lat: 3.9970, lng: 39.7165, media: [{type:'image',src:this.defaultImage}] },
			'4': { id: '4', title: 'Cozy bedsitter near Mtwapa', type: 'bedsitter', price: 8000, description: '', location: 'Mtwapa', lat: 3.9965, lng: 39.7180, media: [{type:'image',src:this.defaultImage}] }
		};
		return staticListings[id];
	}

	openModal(listing) {
		const modal = document.getElementById('detailsModal');
		document.getElementById('modalTitle').textContent = listing.title || '';
		document.getElementById('modalType').textContent = this.getTypeLabel(listing.type || '');
		document.getElementById('modalPrice').textContent = listing.price ? `KES ${listing.price.toLocaleString()}` : '';
		document.getElementById('modalLocation').textContent = listing.location ? `📍 ${listing.location}` : '';
		document.getElementById('modalDescription').textContent = listing.description || '';

		this.renderMediaArea(listing, 0);
		this.renderGallery(listing);

		const contactBtn = document.getElementById('contactBtn');
		if (contactBtn) contactBtn.onclick = (e) => { e.preventDefault(); this.showContactOptions(listing); };

		modal.classList.add('show');
		this.showMapForListing(listing);
		const locateBtn = document.getElementById('locateBtn');
		if (locateBtn) { locateBtn.onclick = () => this.locateUserOnMap(); }
	}

	renderMediaArea(listing, index) {
		const media = listing.media || [];
		const mediaContainer = document.getElementById('modalMedia');
		if (!mediaContainer) return;
		this.pauseModalMedia();
		if (!media.length) { mediaContainer.innerHTML = `<img id="modalImage" class="modal-image" src="${this.escapeHtml(this.defaultImage)}" alt="image">`; this.markActiveThumb(listing, 0); return; }
		const item = media[index] || media[0];
		if (item.type === 'video') {
			mediaContainer.innerHTML = `<video id="modalVideo" class="modal-image" controls style="width:100%;height:auto"><source src="${this.escapeHtml(item.src)}"></video>`;
			const v = document.getElementById('modalVideo'); if (v) v.play().catch(()=>{});
		} else {
			mediaContainer.innerHTML = `<img id="modalImage" class="modal-image" src="${this.escapeHtml(item.src)}" alt="image">`;
		}
		this.markActiveThumb(listing, typeof index === 'number' ? index : 0);
        // make main media clickable to open fullscreen lightbox
        const mainEl = document.getElementById('modalImage') || document.getElementById('modalVideo');
        if (mainEl) { mainEl.style.cursor = 'zoom-in'; mainEl.onclick = () => this.openLightbox(listing, typeof index === 'number' ? index : 0); }
	}

	renderGallery(listing) {
		const gallery = document.getElementById('modalGallery');
		if (!gallery) return; gallery.innerHTML = '';
		const media = listing.media || [];
		if (!media.length) return;
		media.forEach((m, idx) => {
			const wrap = document.createElement('div');
			wrap.className = 'modal-thumb-wrap';
			wrap.style.display = 'inline-block';
			wrap.style.marginRight = '8px';

			const thumb = document.createElement('img');
			thumb.src = m.type === 'image' ? m.src : (m.thumb || this.defaultImage);
			thumb.className = 'modal-thumb';
			thumb.style.objectFit = 'cover';
			thumb.style.cursor = 'pointer';
			thumb.dataset.index = String(idx);

			wrap.appendChild(thumb);

			if (m.type === 'video') {
				const overlay = document.createElement('div');
				overlay.className = 'thumb-overlay';
				overlay.textContent = '▶';
				wrap.appendChild(overlay);
			}

			wrap.onclick = () => { this.openLightbox(listing, idx); };
			gallery.appendChild(wrap);
		});
	}

	pauseModalMedia() {const v = document.querySelector('#modalMedia video'); if (v && typeof v.pause === 'function') try { v.pause(); } catch (e) {} }

	showContactOptions(listing) {
		const phoneRaw = (listing.phone && String(listing.phone)) || this.defaultPhone;
		const digits = phoneRaw.replace(/[^0-9+]/g, ''); let waNumber = digits.replace(/^\+/, ''); if (waNumber.startsWith('0')) waNumber = '254' + waNumber.slice(1);
		const telHref = digits.startsWith('+') ? `tel:${digits}` : `tel:+${waNumber}`; const waHref = `https://wa.me/${waNumber}`;
		const contactActions = document.getElementById('contactActions'); if (!contactActions) return;
		contactActions.innerHTML = `<div style="display:flex;gap:8px;"><button id="callBtn" class="btn" style="flex:1">Call</button><button id="waBtn" class="btn" style="flex:1;background:#25D366">WhatsApp</button></div>`; contactActions.style.display = 'block';
		document.getElementById('callBtn').addEventListener('click', () => { window.location.href = telHref; });
		document.getElementById('waBtn').addEventListener('click', () => { window.open(waHref, '_blank'); });
	}

	async showMapForListing(listing) {
		let lat = listing.lat; let lng = listing.lng;
		if ((!lat || !lng) && listing.location) { const coords = await this.geocodeLocation(listing.location); if (coords) { lat = Number(coords.lat); lng = Number(coords.lon); const s = this.getListings() || []; const i = s.findIndex(x => x.id === listing.id); if (i !== -1) { s[i].lat = lat; s[i].lng = lng; this.saveListings(s); } } }
		this.ensureMap(); if (!this.map) return;
		if (lat && lng) { this.map.setView([lat, lng], 14); if (this.mapMarker) this.map.removeLayer(this.mapMarker); const firstImg = (listing.media && listing.media.find(m => m.type === 'image')) ? listing.media.find(m => m.type === 'image').src : (listing.image || this.defaultImage); const popupHtml = `<div style="text-align:center"><img src="${this.escapeHtml(firstImg)}" style="width:140px;height:auto;border-radius:6px;display:block;margin:0 auto"/><div style="margin-top:6px;font-weight:600">${this.escapeHtml(listing.title || 'Listing')}</div></div>`; this.mapMarker = L.marker([lat, lng]).addTo(this.map).bindPopup(popupHtml, { maxWidth: 220 }); this.mapMarker.openPopup(); } else { this.map.setView([3.9965,39.7180], 12); }
		setTimeout(() => { try { this.map.invalidateSize(); } catch (e) {} }, 250);
	}

	ensureMap() { if (this.map) return; if (typeof L === 'undefined') return; this.map = L.map('map', { scrollWheelZoom: false }).setView([3.9965,39.7180], 12); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map); }

	async geocodeLocation(location) { try { const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(location)}`; const res = await fetch(url, { headers: { 'Accept-Language':'en' } }); if (!res.ok) return null; const data = await res.json(); if (data && data.length) return data[0]; return null; } catch (e) { console.error('Geocode error', e); return null; } }

	markActiveThumb(listing, index) {
		const gallery = document.getElementById('modalGallery'); if (!gallery) return;
		const thumbs = gallery.querySelectorAll('.modal-thumb');
		thumbs.forEach((img, i) => { img.classList.toggle('active', i === (index || 0)); });
	}

	/** Lightbox / fullscreen image viewer */
	openLightbox(listing, index) {
		this.currentLightboxListing = listing;
		this.currentLightboxIndex = typeof index === 'number' ? index : 0;
		this.pauseModalMedia();
		this.renderLightbox();
		const lb = document.getElementById('lightbox'); if (!lb) return;
		lb.classList.add('show'); lb.setAttribute('aria-hidden','false');
		const closeBtn = lb.querySelector('.lightbox-close'); const overlay = lb.querySelector('.lightbox-overlay');
		const prev = lb.querySelector('.lightbox-prev'); const next = lb.querySelector('.lightbox-next');
		if (closeBtn) closeBtn.onclick = () => this.closeLightbox();
		if (overlay) overlay.onclick = () => this.closeLightbox();
		if (prev) prev.onclick = (e) => { e.stopPropagation(); this.prevLightbox(); };
		if (next) next.onclick = (e) => { e.stopPropagation(); this.nextLightbox(); };
		this._lightboxKeyHandler = (e) => { if (e.key === 'Escape') this.closeLightbox(); else if (e.key === 'ArrowLeft') this.prevLightbox(); else if (e.key === 'ArrowRight') this.nextLightbox(); };
		document.addEventListener('keydown', this._lightboxKeyHandler);
	}

	renderLightbox() {
		const lbMedia = document.querySelector('.lightbox-media'); if (!lbMedia || !this.currentLightboxListing) return;
		const media = this.currentLightboxListing.media || []; const item = media[this.currentLightboxIndex] || null;
		lbMedia.innerHTML = '';
		if (!item) { lbMedia.innerHTML = `<img src="${this.escapeHtml(this.defaultImage)}" alt="image">`; return; }
		if (item.type === 'video') { lbMedia.innerHTML = `<video controls autoplay playsinline muted style="max-width:100%;max-height:80vh"><source src="${this.escapeHtml(item.src)}"></video>`; }
		else { lbMedia.innerHTML = `<img src="${this.escapeHtml(item.src)}" alt="image">`; }
		this.markActiveThumb(this.currentLightboxListing, this.currentLightboxIndex);
		const gallery = document.getElementById('modalGallery'); const thumb = gallery ? gallery.querySelectorAll('.modal-thumb')[this.currentLightboxIndex] : null;
		if (thumb && thumb.scrollIntoView) try { thumb.scrollIntoView({behavior:'smooth', inline:'center', block:'nearest'}); } catch(e){}
	}

	closeLightbox() {
		const lb = document.getElementById('lightbox'); if (!lb) return; const v = lb.querySelector('video'); if (v && typeof v.pause === 'function') try { v.pause(); } catch(e){}
		lb.classList.remove('show'); lb.setAttribute('aria-hidden','true'); if (this._lightboxKeyHandler) { document.removeEventListener('keydown', this._lightboxKeyHandler); this._lightboxKeyHandler = null; }
		this.currentLightboxListing = null; this.currentLightboxIndex = 0;
	}

	nextLightbox() { if (!this.currentLightboxListing) return; const m = this.currentLightboxListing.media || []; this.currentLightboxIndex = (this.currentLightboxIndex + 1) % (m.length || 1); this.renderLightbox(); }

	prevLightbox() { if (!this.currentLightboxListing) return; const m = this.currentLightboxListing.media || []; this.currentLightboxIndex = (this.currentLightboxIndex - 1 + (m.length || 1)) % (m.length || 1); this.renderLightbox(); }

	locateUserOnMap() {
		if (!navigator.geolocation) { alert('Geolocation not supported by your browser.'); return; }
		navigator.geolocation.getCurrentPosition((pos) => {
			const lat = pos.coords.latitude; const lng = pos.coords.longitude;
			if (!this.map) this.ensureMap(); if (!this.map) return;
			const userMarker = L.marker([lat, lng], { opacity: 0.9 }).addTo(this.map).bindPopup('You are here').openPopup();
			this.map.setView([lat, lng], 14);
			setTimeout(()=>{ try{ this.map.invalidateSize(); }catch(e){} }, 100);
		}, (err) => { alert('Unable to get your location: ' + err.message); }, { enableHighAccuracy: true, timeout: 10000 });
	}
}

document.addEventListener('DOMContentLoaded', () => { new ListingManager(); });

// Admin footer shortcut: reveal admin link in footer when user presses Ctrl+Shift+A (sessionStorage-persisted)
// - To change the key, modify the `keyCombo` object.
(function() {
	const keyCombo = { ctrl: true, shift: true, key: 'A' };
	const linkId = 'adminShortcut';
	function setLinkVisible(visible) {
		const el = document.getElementById(linkId);
		if (!el) return;
		if (visible) { el.classList.remove('hidden'); el.classList.add('visible'); el.setAttribute('aria-hidden','false'); sessionStorage.setItem('hh_admin_link_visible','1'); }
		else { el.classList.remove('visible'); el.classList.add('hidden'); el.setAttribute('aria-hidden','true'); sessionStorage.removeItem('hh_admin_link_visible'); }
	}
	document.addEventListener('keydown', (e) => {
		if (e.ctrlKey === !!keyCombo.ctrl && e.shiftKey === !!keyCombo.shift && e.key.toLowerCase() === keyCombo.key.toLowerCase()) {
			const currently = sessionStorage.getItem('hh_admin_link_visible') === '1';
			setLinkVisible(!currently);
			if (!currently) alert('Admin link revealed in footer for this session.');
			else alert('Admin link hidden.');
		}
	});
	if (sessionStorage.getItem('hh_admin_link_visible') === '1') setLinkVisible(true);
})();
