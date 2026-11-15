# i18n Extraction & book_a_session.html Translation Gates

## Leaf: Create shared i18n.js
- [x] `i18n.js` created with all translations from index.html (en, id, ja)
- [x] English is the leader/source - all keys in English, translations follow
- [x] Corrupted Japanese text (`эксперии`) fixed
- [x] Default user language is Indonesian (id)

## Leaf: Update index.html
- [x] Inline `window.__I18N` block removed
- [x] `<script src="i18n.js">` added before closing body
- [x] Language switcher still works correctly

## Leaf: Add translation infrastructure to book_a_session.html
- [x] `<script src="i18n.js">` added
- [x] Language switcher HTML/CSS added to nav
- [x] Main translatable elements have `data-i18n` attributes (nav, services, logistics, contact, footer)
- [x] `applyI18N()` called on page load via i18n.js init

## Integration
- [x] Both pages share same i18n.js translations
- [x] Language preference persists to localStorage
- [ ] **TEST**: Verify Japanese switches correctly on book_a_session.html

## Notes
- English = source of truth (leader). To add new content: add English key first, then translate to id/ja
- Indonesian is default user language (`_lang='id'`)
- Translations stored in `window.__I18N` object with en/id/ja keys
