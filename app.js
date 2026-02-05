/**
 * Deck Management - In-memory CRUD operations
 */
class DeckManager {
    constructor() {
        this.decks = [
            { id: 0, name: 'Spanish Vocab', cards: [] },
            { id: 1, name: 'Biology Terms', cards: [] },
            { id: 2, name: 'Math Formulas', cards: [] }
        ];
        this.nextId = 3;
        this.currentDeckId = 0;
    }

    // Create
    addDeck(name) {
        const deck = {
            id: this.nextId++,
            name: name,
            cards: []
        };
        this.decks.push(deck);
        return deck;
    }

    // Read
    getDeck(id) {
        return this.decks.find(deck => deck.id === id);
    }

    getAllDecks() {
        return this.decks;
    }

    // Update
    updateDeck(id, updates) {
        const deck = this.getDeck(id);
        if (deck) {
            Object.assign(deck, updates);
            return deck;
        }
        return null;
    }

    // Delete
    deleteDeck(id) {
        const index = this.decks.findIndex(deck => deck.id === id);
        if (index !== -1) {
            const deleted = this.decks.splice(index, 1);
            return deleted[0];
        }
        return null;
    }

    setCurrentDeck(id) {
        if (this.getDeck(id)) {
            this.currentDeckId = id;
            return true;
        }
        return false;
    }

    getCurrentDeck() {
        return this.getDeck(this.currentDeckId);
    }
}

/**
 * Accessible Modal Component
 * Features:
 * - Focus trap (focus stays within modal)
 * - ESC to close
 * - Return focus to opener
 * - ARIA attributes for screen readers
 */
class AccessibleModal {
    constructor(modalSelector, overlaySelector) {
        this.modal = document.querySelector(modalSelector);
        this.overlay = document.querySelector(overlaySelector);
        this.focusTrapElements = null;
        this.previousActiveElement = null;
        this.closeBtn = this.modal.querySelector('[id*="close"]');
        this.cancelBtn = this.modal.querySelector('[id*="cancel"]');
        
        // Store bound method for proper event listener removal
        this.boundKeyDown = this.handleKeyDown.bind(this);

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Close button
        this.closeBtn?.addEventListener('click', () => this.close());

        // Cancel button
        this.cancelBtn?.addEventListener('click', () => this.close());

        // Overlay click to close
        this.overlay?.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.close();
            }
        });

        // ESC key to close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !this.overlay.hidden) {
                this.close();
            }
        });
    }

    /**
     * Get all focusable elements within the modal
     */
    getFocusableElements() {
        const focusableSelectors = [
            'button',
            '[href]',
            'input',
            'select',
            'textarea',
            '[tabindex]:not([tabindex="-1"])'
        ];
        return Array.from(
            this.modal.querySelectorAll(focusableSelectors.join(','))
        ).filter(el => !el.disabled && el.offsetParent !== null);
    }

    /**
     * Focus trap - keeps focus within modal
     */
    handleKeyDown(e) {
        if (e.key !== 'Tab') return;

        const focusableElements = this.getFocusableElements();
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
            // Shift + Tab
            if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
            }
        } else {
            // Tab
            if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
            }
        }
    }

    /**
     * Open the modal
     */
    open(triggerElement) {
        this.previousActiveElement = triggerElement || document.activeElement;
        this.overlay.hidden = false;
        this.modal.showModal();

        // Set focus to first focusable element
        const focusableElements = this.getFocusableElements();
        if (focusableElements.length > 0) {
            focusableElements[0].focus();
        }

        // Add keyboard trap listener with stored bound method
        this.modal.addEventListener('keydown', this.boundKeyDown);
    }

    /**
     * Close the modal and return focus to opener
     */
    close() {
        this.overlay.hidden = true;
        this.modal.close();

        // Remove keyboard trap listener with stored bound method
        this.modal.removeEventListener('keydown', this.boundKeyDown);

        // Return focus to the element that opened the modal
        if (this.previousActiveElement && this.previousActiveElement.focus) {
            this.previousActiveElement.focus();
        }
    }

    /**
     * Reset form inside modal
     */
    resetForm() {
        const form = this.modal.querySelector('form');
        if (form) form.reset();
    }
}

/**
 * UI Manager - Handles display updates
 */
class UIManager {
    constructor(deckManager) {
        this.deckManager = deckManager;
    }

    updateDecksList() {
        const decksList = document.getElementById('decks-list');
        const decks = this.deckManager.getAllDecks();

        // Clear existing deck buttons
        decksList.innerHTML = '';

        // Add deck buttons
        decks.forEach(deck => {
            const li = document.createElement('li');
            const button = document.createElement('button');
            button.className = 'deck-btn';
            button.dataset.id = deck.id;
            button.textContent = deck.name;

            button.addEventListener('click', () => {
                this.selectDeck(deck.id);
            });

            li.appendChild(button);
            decksList.appendChild(li);
        });
    }

    selectDeck(deckId) {
        this.deckManager.setCurrentDeck(deckId);
        const deck = this.deckManager.getCurrentDeck();
        const uiMgr = this;

        // Update title
        document.getElementById('current-deck-title').textContent = deck.name;

        // Update cards display
        const cardsGrid = document.getElementById('cards-grid');
        if (deck.cards.length === 0) {
            cardsGrid.innerHTML = '<p style="grid-column: 1/-1; color: #9ca3af;">No cards in this deck yet</p>';
        } else {
            cardsGrid.innerHTML = deck.cards
                .map((card, index) => `
                    <div class="card" role="button" tabindex="0" aria-label="Flashcard - click to flip">
                        <button class="card-edit" data-index="${index}" aria-label="Edit card" title="Edit this card">✎</button>
                        <button class="card-delete" data-index="${index}" aria-label="Delete card" title="Delete this card">×</button>
                        <div class="card-front">${escapeHtml(card.front)}</div>
                        <div class="card-back">${escapeHtml(card.back)}</div>
                    </div>`)
                .join('');
            
            // Add click and keyboard handlers for flip animation, edit, and delete
            setTimeout(() => {
                document.querySelectorAll('.card').forEach(cardEl => {
                    // Flip on card click (but not on buttons)
                    cardEl.addEventListener('click', function(e) {
                        if (!e.target.closest('.card-delete') && !e.target.closest('.card-edit')) {
                            this.classList.toggle('flipped');
                        }
                    });
                    
                    // Flip on keyboard
                    cardEl.addEventListener('keydown', (e) => {
                        if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('.card-delete') && !e.target.closest('.card-edit')) {
                            e.preventDefault();
                            cardEl.classList.toggle('flipped');
                        }
                    });
                    
                    // Edit button click
                    const editBtn = cardEl.querySelector('.card-edit');
                    editBtn?.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const index = parseInt(editBtn.dataset.index, 10);
                        window.cardModalState = { isEditing: true, cardIndex: index, deckId: deckId };
                        document.getElementById('card-modal-title').textContent = 'Edit Card';
                        document.getElementById('card-submit-btn').textContent = 'Update Card';
                        document.getElementById('card-front').value = deck.cards[index].front;
                        document.getElementById('card-back').value = deck.cards[index].back;
                            window.cardModal.open(editBtn);
                    });
                    
                    // Delete button click
                    const deleteBtn = cardEl.querySelector('.card-delete');
                    deleteBtn?.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const index = parseInt(deleteBtn.dataset.index, 10);
                        deck.cards.splice(index, 1);
                        uiMgr.selectDeck(deckId);
                    });
                });
            }, 0);
        }

        // Update button states
        document.querySelectorAll('.deck-btn').forEach(btn => {
            btn.style.background = btn.dataset.id === String(deckId) ? 'var(--primary)' : 'var(--bg-light)';
            btn.style.color = btn.dataset.id === String(deckId) ? 'white' : 'var(--text-dark)';
        });
    }
}

/* Utility: escape HTML to prevent injection when rendering user content */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Initialize app
 */
function initApp() {
    const deckManager = new DeckManager();
    const uiManager = new UIManager(deckManager);
    const modal = new AccessibleModal('#modal', '#modal-overlay');
    const cardModal = new AccessibleModal('#card-modal', '#card-modal-overlay');
    window.cardModal = cardModal;
    // Study state (in-place view)
    let studyOrder = [];
    let studyPos = 0;
    let studyDeckId = null;
    let _prevCardsHTML = null;

    function enterStudyMode() {
        const cardsGrid = document.getElementById('cards-grid');
        _prevCardsHTML = cardsGrid.innerHTML;
        cardsGrid.innerHTML = `
            <div class="study-container" style="grid-column:1/-1; display:flex; flex-direction:column; align-items:center; gap:1rem;">
                <div id="study-card" class="card" tabindex="0" role="button" aria-label="Study card">
                    <div class="card-front" id="study-front"></div>
                    <div class="card-back" id="study-back"></div>
                </div>
                <div style="display:flex; gap:0.5rem; align-items:center;">
                    <button id="in-study-flip" class="btn-secondary">Flip</button>
                    <button id="in-study-next" class="btn-primary">Next</button>
                    <button id="in-study-end" class="btn-secondary">End Study</button>
                    <span id="study-progress" style="margin-left:1rem; color:var(--text-light)"></span>
                </div>
            </div>`;

        // attach listeners
        document.getElementById('in-study-flip').addEventListener('click', () => {
            document.getElementById('study-card').classList.toggle('flipped');
        });
        document.getElementById('in-study-next').addEventListener('click', nextStudyCard);
        document.getElementById('in-study-end').addEventListener('click', exitStudyMode);

        const sc = document.getElementById('study-card');
        sc.addEventListener('click', () => {
            sc.classList.toggle('flipped');
        });

        sc.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                sc.classList.toggle('flipped');
            } else if (e.key === 'ArrowRight') {
                nextStudyCard();
            } else if (e.key === 'Escape') {
                exitStudyMode();
            }
        });
    }

    function exitStudyMode() {
        const cardsGrid = document.getElementById('cards-grid');
        studyOrder = [];
        studyPos = 0;
        studyDeckId = null;
        if (_prevCardsHTML !== null) {
            cardsGrid.innerHTML = _prevCardsHTML;
            _prevCardsHTML = null;
            uiManager.selectDeck(deckManager.currentDeckId);
        } else {
            uiManager.selectDeck(deckManager.currentDeckId);
        }
    }

    function startStudy(deckId) {
        const deck = deckManager.getDeck(deckId);
        if (!deck || deck.cards.length === 0) {
            alert('No cards to study in this deck.');
            return;
        }
        // shuffle indices
        studyOrder = deck.cards.map((_, i) => i).sort(() => Math.random() - 0.5);
        studyPos = 0;
        studyDeckId = deckId;
        enterStudyMode();
        showStudyCard(studyPos);
    }

    function showStudyCard(position) {
        const deck = deckManager.getDeck(studyDeckId);
        if (!deck) return;
        const cardIndex = studyOrder[position];
        const card = deck.cards[cardIndex];
        const frontEl = document.getElementById('study-front');
        const backEl = document.getElementById('study-back');
        const studyCardEl = document.getElementById('study-card');
        frontEl.textContent = card.front;
        backEl.textContent = card.back;
        studyCardEl.classList.remove('flipped');
        // focus for keyboard users
        studyCardEl.focus();
        // store current index on element for potential edit/delete
        studyCardEl.dataset.cardIndex = cardIndex;
        const progress = document.getElementById('study-progress');
        progress.textContent = `${position + 1} / ${studyOrder.length}`;
    }

    function nextStudyCard() {
        studyPos += 1;
        if (studyPos >= studyOrder.length) {
            alert('Study session complete.');
            exitStudyMode();
            return;
        }
        showStudyCard(studyPos);
    }

    // Update UI on load
    uiManager.updateDecksList();
    uiManager.selectDeck(0);

    // New deck button
    document.getElementById('new-deck-btn').addEventListener('click', function() {
        modal.open(this);
        modal.resetForm();
    });

    // Deck form submission
    document.getElementById('deck-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const deckName = document.getElementById('deck-name').value.trim();

        if (deckName) {
            const newDeck = deckManager.addDeck(deckName);
            uiManager.updateDecksList();
            uiManager.selectDeck(newDeck.id);
            modal.close();
        }
    });

    // Add card button
    document.getElementById('add-card-btn').addEventListener('click', function() {
        document.getElementById('card-modal-title').textContent = 'Add Card';
        document.getElementById('card-submit-btn').textContent = 'Add Card';
        window.cardModalState = { isEditing: false };
        cardModal.open(this);
        cardModal.resetForm();
    });

    // Study button
    document.getElementById('study-btn').addEventListener('click', function() {
        const currentDeck = deckManager.getCurrentDeck();
        startStudy(currentDeck.id);
    });

    // Card form submission (handles both add and edit)
    document.getElementById('card-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const front = document.getElementById('card-front').value.trim();
        const back = document.getElementById('card-back').value.trim();

        if (!front || !back) return;

        const currentDeck = deckManager.getCurrentDeck();
        const state = window.cardModalState || {};

        if (state.isEditing && state.cardIndex !== undefined) {
            // Update existing card
            currentDeck.cards[state.cardIndex] = { front, back };
        } else {
            // Add new card
            currentDeck.cards.push({ front, back });
        }
        
        uiManager.selectDeck(currentDeck.id);
        cardModal.close();
    });

    
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
