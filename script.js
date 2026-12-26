// ========================================
// NAVIGATION & ACTIVE LINK
// ========================================
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');
const navbar = document.getElementById('navbar');

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('active');
        hamburger.classList.toggle('active', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
            hamburger.setAttribute('aria-expanded', 'false');
        });
    });
}

// Highlight current page link in navbar
(function highlightCurrentRoute() {
    const normalize = (path) => path.replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
    const currentPath = normalize(window.location.pathname);

    document.querySelectorAll('.nav-link').forEach((link) => {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#')) return;
        const linkPath = normalize(new URL(href, window.location.origin).pathname);
        if (linkPath === currentPath || (linkPath !== '/' && currentPath.startsWith(linkPath))) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
    });
})();

// Smooth scrolling for same-page anchor links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target) {
            e.preventDefault();
            const offsetTop = target.offsetTop - 80;
            window.scrollTo({ top: offsetTop, behavior: 'smooth' });
        }
    });
});

// ========================================
// CONSOLIDATED PASSIVE SCROLL HANDLER
// ========================================
const heroContent = document.querySelector('.hero-content');
const sections = Array.from(document.querySelectorAll('section[id]'));
let sectionOffsets = [];

function cacheSectionOffsets() {
    sectionOffsets = sections.map((section) => ({
        id: section.getAttribute('id'),
        top: section.offsetTop - 100,
        bottom: section.offsetTop - 100 + section.offsetHeight
    }));
}

if (sections.length > 0) {
    cacheSectionOffsets();
    window.addEventListener('resize', cacheSectionOffsets, { passive: true });
}

// Scroll-to-top button
const scrollTopBtn = document.createElement('button');
scrollTopBtn.type = 'button';
scrollTopBtn.className = 'scroll-top-btn';
scrollTopBtn.setAttribute('aria-label', 'Back to top');
scrollTopBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
document.body.appendChild(scrollTopBtn);

scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

let scrollTicking = false;
window.addEventListener(
    'scroll',
    () => {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(() => {
            const scrollY = window.pageYOffset;

            if (navbar) {
                navbar.style.boxShadow =
                    scrollY > 100 ? '0 5px 30px rgba(0, 0, 0, 0.15)' : '0 2px 20px rgba(0, 0, 0, 0.1)';
            }

            if (heroContent && scrollY < window.innerHeight) {
                heroContent.style.transform = `translateY(${scrollY * 0.35}px)`;
                heroContent.style.opacity = String(Math.max(0, 1 - scrollY / window.innerHeight));
            }

            scrollTopBtn.classList.toggle('is-visible', scrollY > 500);

            if (sectionOffsets.length > 0 && window.location.pathname === '/') {
                for (const s of sectionOffsets) {
                    if (scrollY > s.top && scrollY <= s.bottom) {
                        document.querySelectorAll('.nav-link[href^="#"]').forEach((link) => {
                            link.classList.toggle('active', link.getAttribute('href') === `#${s.id}`);
                        });
                        break;
                    }
                }
            }

            scrollTicking = false;
        });
    },
    { passive: true }
);

// ========================================
// FORM HANDLING
// ========================================
const GOOGLE_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbwIC2ygsHrQdIMIqSjrBTrrjH9peqIyS3Ijv1aihqFRdJP1rrvnSTijVKrCufomv8kQ-A/exec';

const enquiryForm = document.getElementById('enquiry-form');

function sanitizeInput(input) {
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML.trim();
}

function validateName(name) {
    const sanitized = sanitizeInput(name);
    if (sanitized.length < 2 || sanitized.length > 50) {
        return { valid: false, message: 'Name must be between 2 and 50 characters' };
    }
    if (!/^[a-zA-Z\s.'-]+$/.test(sanitized)) {
        return { valid: false, message: 'Name contains invalid characters' };
    }
    return { valid: true, value: sanitized };
}

function validateEmail(email) {
    const sanitized = sanitizeInput(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitized)) {
        return { valid: false, message: 'Please enter a valid email address' };
    }
    if (sanitized.length > 100) {
        return { valid: false, message: 'Email is too long' };
    }
    return { valid: true, value: sanitized.toLowerCase() };
}

function validatePhone(phone) {
    const sanitized = sanitizeInput(phone);
    let cleaned = sanitized.replace(/[\s\-()]/g, '');
    if (cleaned.startsWith('+91')) cleaned = cleaned.slice(3);
    else if (cleaned.length === 12 && cleaned.startsWith('91')) cleaned = cleaned.slice(2);
    else if (cleaned.length === 11 && cleaned.startsWith('0')) cleaned = cleaned.slice(1);
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
        return { valid: false, message: 'Please enter a valid 10-digit Indian phone number' };
    }
    return { valid: true, value: cleaned };
}

function validateMessage(message) {
    const sanitized = sanitizeInput(message);
    if (sanitized.length < 5) {
        return { valid: false, message: 'Message must be at least 5 characters long' };
    }
    if (sanitized.length > 1000) {
        return { valid: false, message: 'Message is too long (max 1000 characters)' };
    }
    return { valid: true, value: sanitized };
}

function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.style.cssText = `
        position: fixed;
        top: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: ${isError ? 'linear-gradient(135deg, #f44336 0%, #d32f2f 100%)' : 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)'};
        color: white;
        padding: 16px 32px;
        border-radius: 50px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        z-index: 10000;
        font-weight: 600;
        max-width: 85%;
        text-align: center;
    `;
    toast.textContent = (isError ? '✗ ' : '✓ ') + message;
    const host = document.querySelector('dialog[open]') || document.body;
    host.appendChild(toast);
    setTimeout(() => toast.remove(), isError ? 4000 : 5000);
}

function bindEnquiryForm(formEl, onSuccessCallback) {
    if (!formEl) return;
    formEl.setAttribute('novalidate', '');
    const submitButton = formEl.querySelector('button[type="submit"]');

    const errorBox = document.createElement('p');
    errorBox.className = 'form-error-msg';
    errorBox.setAttribute('role', 'alert');
    errorBox.setAttribute('aria-live', 'polite');
    formEl.insertBefore(errorBox, submitButton);

    const setFieldError = (field, msg) => {
        errorBox.textContent = msg;
        errorBox.classList.add('is-visible');
        if (field) {
            field.style.borderColor = '#c62828';
            field.focus();
        }
        showToast(msg, true);
    };

    const clearErrors = () => {
        errorBox.textContent = '';
        errorBox.classList.remove('is-visible');
        formEl.querySelectorAll('input, select, textarea').forEach((el) => {
            el.style.borderColor = '';
        });
    };

    formEl.querySelectorAll('input, select, textarea').forEach((el) => {
        el.addEventListener('input', clearErrors);
        el.addEventListener('change', clearErrors);
    });

    formEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors();

        const nameInput = formEl.querySelector('[name="name"]');
        const emailInput = formEl.querySelector('[name="email"]');
        const phoneInput = formEl.querySelector('[name="phone"]');
        const danceSelect = formEl.querySelector('[name="dance-type"]');
        const messageInput = formEl.querySelector('[name="message"]');

        const nameValidation = validateName(nameInput.value);
        if (!nameValidation.valid) return setFieldError(nameInput, nameValidation.message);

        let emailValue = 'no-email@bhavayami-nrithalaya.in';
        if (emailInput && emailInput.value.trim() !== '') {
            const emailValidation = validateEmail(emailInput.value);
            if (!emailValidation.valid) return setFieldError(emailInput, emailValidation.message);
            emailValue = emailValidation.value;
        }

        const phoneValidation = validatePhone(phoneInput.value);
        if (!phoneValidation.valid) return setFieldError(phoneInput, phoneValidation.message);

        const danceType = danceSelect ? danceSelect.value : '';
        if (!danceType) return setFieldError(danceSelect, 'Please select a dance form');

        const messageValidation = validateMessage(messageInput.value);
        if (!messageValidation.valid) return setFieldError(messageInput, messageValidation.message);

        const formData = {
            name: nameValidation.value,
            email: emailValue,
            phone: phoneValidation.value,
            danceType,
            message: messageValidation.value,
            timestamp: new Date().toISOString()
        };

        submitButton.disabled = true;
        const originalText = submitButton.textContent;
        submitButton.textContent = 'Sending...';

        try {
            await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            formEl.reset();
            clearErrors();
            if (onSuccessCallback) onSuccessCallback();
            showToast('Thank you! We will contact you soon.');
        } catch (error) {
            console.error('Error submitting form:', error);
            setFieldError(null, 'Something went wrong. Please try again or call us directly.');
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }
    });
}

if (enquiryForm) {
    const danceSelect = document.getElementById('dance-type');
    const validDances = ['bharatanatyam', 'semiclassical', 'folk', 'thiruvathira', 'nrithyayoga', 'competition'];
    const rawHash = window.location.hash.replace(/^#/, '');
    const hashValue = rawHash.startsWith('dance=') ? rawHash.slice(6) : rawHash;
    const params = new URLSearchParams(window.location.search);
    const danceParam = params.get('dance') || hashValue;

    if (danceSelect && danceParam && validDances.includes(danceParam)) {
        danceSelect.value = danceParam;
    }

    // Remove legacy ?dance= query param from the visible URL after reading it
    if (params.has('dance') && window.history && window.history.replaceState) {
        params.delete('dance');
        const cleanQuery = params.toString();
        const cleanUrl = window.location.pathname + (cleanQuery ? `?${cleanQuery}` : '') + (hashValue ? `#${hashValue}` : '');
        window.history.replaceState(null, '', cleanUrl);
    }

    bindEnquiryForm(enquiryForm);
}

// ========================================
// LEAD CAPTURE POPUP MODAL AFTER PAGE LOAD
// ========================================
(function initLeadEnquiryPopup() {
    if (window.location.pathname.startsWith('/contact')) return;
    if (sessionStorage.getItem('enquiry_popup_shown') === '1') return;

    const popupDialog = document.createElement('dialog');
    popupDialog.className = 'enquiry-dialog';
    popupDialog.setAttribute('aria-labelledby', 'popup-enquiry-title');
    popupDialog.setAttribute('closedby', 'any');
    popupDialog.innerHTML = `
        <div class="enquiry-dialog-header">
            <h2 id="popup-enquiry-title">Admissions Open — Enquire Now</h2>
            <p>Weekend &amp; after-school dance batches at Lenin Balavadi, Vazhuthacaud.</p>
            <button type="button" class="enquiry-dialog-close" aria-label="Close enquiry popup">✕</button>
        </div>
        <div class="enquiry-dialog-body">
            <form id="popup-enquiry-form">
                <div class="form-group">
                    <label for="popup-name" class="sr-only">Your Name</label>
                    <input type="text" id="popup-name" name="name" placeholder="Parent / Student Name" autocomplete="name" required>
                </div>
                <div class="form-group">
                    <label for="popup-phone" class="sr-only">Phone Number</label>
                    <input type="tel" id="popup-phone" name="phone" placeholder="10-Digit Phone / WhatsApp" autocomplete="tel" inputmode="tel" required>
                </div>
                <div class="form-group">
                    <label for="popup-dance-type" class="sr-only">Select Dance Form</label>
                    <select id="popup-dance-type" name="dance-type" required>
                        <option value="">Select Dance Program</option>
                        <option value="bharatanatyam">Bharatanatyam</option>
                        <option value="semiclassical">Semi-Classical</option>
                        <option value="folk">Kerala Folk Dance</option>
                        <option value="thiruvathira">Thiruvathira</option>
                        <option value="nrithyayoga">Nrithyayoga</option>
                        <option value="competition">Kalolsavam / Competition Coaching</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="popup-message" class="sr-only">Message</label>
                    <textarea id="popup-message" name="message" rows="3" placeholder="Student age &amp; preferred batch (Weekend / Tue-Thu)" required></textarea>
                </div>
                <button type="submit" class="btn btn-primary btn-block">Request Callback</button>
            </form>
        </div>
    `;
    document.body.appendChild(popupDialog);

    const closeBtn = popupDialog.querySelector('.enquiry-dialog-close');
    const popupForm = popupDialog.querySelector('#popup-enquiry-form');

    closeBtn.addEventListener('click', () => popupDialog.close());
    popupDialog.addEventListener('click', (e) => {
        if (e.target === popupDialog) popupDialog.close();
    });

    popupDialog.addEventListener('close', () => {
        sessionStorage.setItem('enquiry_popup_shown', '1');
    });

    bindEnquiryForm(popupForm, () => popupDialog.close());

    const openPopup = () => {
        setTimeout(() => {
            if (!popupDialog.open && !document.querySelector('dialog[open]')) {
                popupDialog.showModal();
            }
        }, 1500);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', openPopup, { once: true });
    } else {
        openPopup();
    }
})();

// Auto-select dance form when clicking Enquire Now on homepage
document.querySelectorAll('.class-enroll-btn').forEach((btn) => {
    btn.addEventListener('click', function () {
        const danceType = this.getAttribute('data-dance');
        const selectElement = document.getElementById('dance-type');
        if (selectElement && danceType) {
            selectElement.value = danceType;
            selectElement.style.borderColor = '#4CAF50';
        }
    });
});

// ========================================
// ACCESSIBLE NATIVE <dialog> GALLERY LIGHTBOX
// ========================================
(function initGalleryLightbox() {
    const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));
    if (galleryItems.length === 0) return;

    const images = galleryItems
        .map((item) => {
            const img = item.querySelector('img');
            return img ? { src: img.currentSrc || img.src, alt: img.alt || 'Dance performance' } : null;
        })
        .filter(Boolean);

    if (images.length === 0) return;

    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox-dialog';
    dialog.setAttribute('aria-label', 'Photo gallery lightbox');
    dialog.setAttribute('closedby', 'any');
    dialog.innerHTML = `
        <div class="lightbox-dialog-inner">
            <div class="lightbox-dialog-bar">
                <span class="lightbox-dialog-counter">1 / ${images.length}</span>
                <button type="button" class="lightbox-dialog-close" aria-label="Close photo viewer">Close ✕</button>
            </div>
            <img src="" alt="">
            <p class="lightbox-dialog-caption"></p>
            <div class="lightbox-dialog-controls">
                <button type="button" class="lightbox-dialog-nav" data-dir="-1" aria-label="Previous photo">← Previous</button>
                <button type="button" class="lightbox-dialog-nav" data-dir="1" aria-label="Next photo">Next →</button>
            </div>
        </div>
    `;
    document.body.appendChild(dialog);

    const dialogImg = dialog.querySelector('img');
    const dialogCaption = dialog.querySelector('.lightbox-dialog-caption');
    const dialogCounter = dialog.querySelector('.lightbox-dialog-counter');
    const closeBtn = dialog.querySelector('.lightbox-dialog-close');
    let currentIndex = 0;

    function renderSlide(index) {
        currentIndex = (index + images.length) % images.length;
        dialogImg.src = images[currentIndex].src;
        dialogImg.alt = images[currentIndex].alt;
        dialogCaption.textContent = images[currentIndex].alt;
        dialogCounter.textContent = `${currentIndex + 1} / ${images.length}`;
    }

    galleryItems.forEach((item, index) => {
        const trigger = item.querySelector('.gallery-trigger') || item;
        trigger.addEventListener('click', () => {
            renderSlide(index);
            dialog.showModal();
        });
    });

    closeBtn.addEventListener('click', () => dialog.close());

    dialog.querySelectorAll('.lightbox-dialog-nav').forEach((btn) => {
        btn.addEventListener('click', () => {
            renderSlide(currentIndex + Number(btn.dataset.dir));
        });
    });

    // Backdrop click fallback for browsers without closedby="any"
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
    });

    dialog.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') renderSlide(currentIndex - 1);
        if (e.key === 'ArrowRight') renderSlide(currentIndex + 1);
    });
})();

// ========================================
// DYNAMIC YEAR IN FOOTER
// ========================================
const currentYear = new Date().getFullYear();
const footerText = document.querySelector('.footer-bottom p');
if (footerText) {
    footerText.innerHTML = footerText.innerHTML.replace('2026', String(currentYear));
}
