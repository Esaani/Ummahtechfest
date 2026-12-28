import { Component, useState } from 'react'
import logo from '../assets/logo.png'
import AdminLogin from '../admin/AdminLogin.jsx'
import { getSession, signOut, viewsFor } from '../admin/auth.js'
import defaultSpeakers from '../data/speakers.js'
import { cmsUrl, saveSpeakers } from '../cms.js'

// Admin (CMS) preview for Ummah Tech Fest 2027.
// Design and behaviour only: nothing is saved. Connect each list to the database/API
// (speakers, schedule, passes, FAQ, registrations, gallery, partners, enquiries,
// volunteer roles and applications, budget, income, expenses, staff, roles, pages).
class AdminPreview extends Component {
  constructor(props) {
    super(props);
    const S = (o) => Object.assign({ id: Math.random().toString(36).slice(2) }, o);
    this.state = {
      view: 'dashboard', sw: {}, forms: {}, toast: '', done: {},
      ev: { name: 'Ummah Tech Fest 2027', theme: 'The Future of Work with AI', date: 'Friday 15 January 2027', time: '1:30 – 4:00 PM GMT', venue: 'Accra AI Community Centre (AICC)', city: 'Accra, Ghana', reg: 'https://luma.com/vzal9hm4', donate: 'https://paystack.shop/pay/ummahtechfest', email: 'marketing@ummahtechfest.com', phones: '+233 24 086 3405 · +233 20 491 0490', social: '@ummahtechfest', facebook: 'https://www.facebook.com/share/1AKAmdwoEG/', whatsapp: 'https://chat.whatsapp.com/FvtypTb38Ha6o5Z9n6nzOz', instagram: 'https://www.instagram.com/ummahtechfest', tiktok: 'https://www.tiktok.com/@ummahtechfest', linkedin: 'https://lnkd.in/p/dguNKWZe', mission: 'Nurturing tech talent within the Ummah to benefit all of humanity.' },
      data: {
        speakers: defaultSpeakers.map((sp) => S({ name: sp.name, role: sp.role, group: sp.group, status: sp.status, photo: sp.photo, linkedin: sp.social.linkedin, x: sp.social.x, instagram: sp.social.instagram, facebook: sp.social.facebook })),
        schedule: [
          ['1:30 – 1:45 PM', 'Registration & arrival', 'Arrival', 'Sign in, collect your badge and take your seat.'],
          ['1:45 – 2:00 PM', 'Opening ceremony', 'Ceremony', 'Call to order, opening prayer and welcome remarks.'],
          ['2:00 – 2:20 PM', "Keynote: AI & Africa's Workforce", 'Keynote', 'How automation and generative AI are reshaping work.'],
          ['2:20 – 2:30 PM', 'Lightning talk: Skills That Endure', 'Talk', 'Human skills that stay valuable in an AI world.'],
          ['2:30 – 3:10 PM', 'Panel: AI, Jobs & Opportunity in Africa', 'Panel', 'Industry, community and creator voices, with Q&A.'],
          ['3:10 – 3:15 PM', 'Coffee break & networking', 'Break', 'Grab a coffee and meet other attendees.'],
          ['3:15 – 3:52 PM', 'Workshop: Hands-On with AI Tools', 'Workshop', 'Bring your laptop or phone and build with AI.'],
          ['3:52 – 4:00 PM', 'Closing ceremony', 'Ceremony', 'Appreciation of partners, vote of thanks and closing prayer.'],
          ['4:00 PM', 'Group photo & networking', 'Networking', 'Official photo, media interviews and open networking.']
        ].map(([time, title, label, desc]) => S({ time, title, label, desc })),
        who: [
          ['Students', 'Getting ready for a job market reshaped by AI.', 'A practical AI skill you can use tomorrow.'],
          ['Young professionals', 'Using AI to work smarter in the roles they have today.', 'Tools to save hours every week.'],
          ['Founders', 'Building products and businesses with AI at the core.', 'Ideas and contacts to grow faster.'],
          ['Community leaders', 'Bringing digital skills to the people they serve.', 'A network of partners to work with.']
        ].map(([title, text, leave]) => S({ title, text, leave })),
        quotes: [
          S({ name: 'Saani Eliasu', title: 'Co-founder', quote: "We're building Ummah Tech Fest 2027 so that every participant leaves with at least one AI skill they can use the very next day.", status: 'Published' }),
          S({ name: 'Mylar', title: 'Chief Developer Engineer', quote: 'We built this site so you can find the agenda, register and join online in a few taps, on any phone.', status: 'Published' }),
          S({ name: 'Salma', title: 'Event Lead', quote: 'On 15 January we want every guest to feel welcome, learn something hands-on and leave with a new connection.', status: 'Published' })
        ],
        passes: [S({ name: 'General Attendee Pass', price: '0', badge: 'Free', status: 'Open' })],
        faq: [
          ['Is the event really free?', 'Yes. The General Attendee Pass costs nothing. Seats in the room are limited, so register early.'],
          ['Can I join online?', 'Yes. Choose “Online” when you register and we will email you the joining link.'],
          ['What should I bring?', 'Your laptop or phone for the hands-on AI workshop.'],
          ['Where is the venue?', 'Accra AI Community Centre (AICC), Accra, Ghana.']
        ].map(([q, a]) => S({ q, a, status: 'Shown' })),
        regs: [], gallery: [], partners: [], enquiries: [], apps: [], income: [], expenses: [],
        vroles: ['Registration desk', 'Ushering & hospitality', 'Media & photography', 'Tech support', 'Social media', 'Logistics'].map((role) => S({ role, status: 'Shown' })),
        budget: [['Pull-up banners (2)', 1200], ['Souvenirs (stickers, pens, T-shirts, bottles)', 3000], ['Food', 10000], ['Media', 500], ['Photo backdrop', 600]].map(([line, planned]) => S({ line, planned: String(planned) })),
        staff: [S({ name: 'Saani Eliasu', title: 'Co-founder', email: '', role: 'Super admin', status: 'Active' }), S({ name: 'Mylar', title: 'Chief Developer Engineer', email: '', role: 'Super admin', status: 'Invited' }), S({ name: 'Salma', title: 'Event Lead', email: '', role: 'Event lead', status: 'Invited' })],
        roles: [['Super admin', 'All sections, including Staff and Finance'], ['Event lead', 'Event details, Homepage, Speakers, Schedule, Passes, FAQ, Gallery, Volunteers'], ['Content editor', 'Homepage, Speakers, Schedule, FAQ, Team quotes, Gallery, Pages'], ['Finance officer', 'Finance; view Sponsors and Enquiries'], ['Volunteer coordinator', 'Volunteer Portal; view Registrations']].map(([role, can]) => S({ role, can })),
        pages: [['Schedule', 'On'], ['Speakers', 'On'], ['Tickets', 'On'], ['Sponsor', 'On'], ['Volunteer', 'On'], ['Gallery', 'Off'], ['Archive', 'Off'], ['Code of Conduct', 'On'], ['Privacy Policy', 'On']].map(([page, menu]) => S({ page, menu, text: '' }))
      }
    };
  }
  flash(msg) { this.setState({ toast: msg }); clearTimeout(this._t); this._t = setTimeout(() => this.setState({ toast: '' }), 2200); }
  componentWillUnmount() { clearTimeout(this._t); }
  syncSpeakers(list) {
    if (!cmsUrl) return
    const out = list.map((p) => ({ id: p.id, name: p.name, role: p.role, group: p.group, status: p.status, photo: p.photo || '', social: { linkedin: p.linkedin || '', x: p.x || '', instagram: p.instagram || '', facebook: p.facebook || '' } }))
    saveSpeakers(out, this.props.token).then(() => this.flash('Speakers saved to the website')).catch((e) => this.flash(e.message))
  }
  allowed() { return viewsFor(this.props.user && this.props.user.role) }
  componentDidMount() { const a = this.allowed(); if (!a.includes(this.state.view)) this.setState({ view: a[0] }) }
  renderVals() {
    const st = this.state, d = st.data;
    const money = (n) => 'GH₵' + Number(n || 0).toLocaleString('en-GB');
    const sum = (arr, k) => arr.reduce((a, x) => a + (parseFloat(x[k]) || 0), 0);
    const PILL_ON = ['Published', 'Open', 'Shown', 'Active', 'On', 'Accepted', 'Yes', 'Attached'];
    const pill = (t) => ({ isPill: true, text: String(t).toUpperCase(), pillBg: PILL_ON.includes(t) ? '#A8E00A' : '#E3E6DD' });
    const txt = (t, bold) => ({ isText: true, text: (t === '' || t == null) ? '—' : String(t), weight: bold ? 700 : 400 });
    const photo = (p) => p.photo ? { isImg: true, img: p.photo } : { isInitials: true, text: (p.name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase() };
    const budgetNames = d.budget.map((b) => b.line);
    const roleNames = d.roles.map((r) => r.role);
    const C = {
      speakers: { title: 'Speakers', note: 'Drafts stay hidden on the website.', add: '+ Add speaker', item: 'speaker', cols: ['PHOTO', 'NAME', 'ROLE', 'GROUP', 'SOCIAL', 'STATUS'], fields: [['name', 'Full name'], ['role', 'Role and organisation'], ['group', 'Group', ['Panelist', 'Workshop facilitator', 'MC', 'Panel moderator', 'Keynote speaker']], ['status', 'Status', ['Draft', 'Published']], ['linkedin', 'LinkedIn link', 'url'], ['x', 'X (Twitter) link', 'url'], ['instagram', 'Instagram link', 'url'], ['facebook', 'Facebook link', 'url']], cells: (p) => [photo(p), txt(p.name, 1), txt(p.role), txt(p.group), txt([['linkedin', 'LinkedIn'], ['x', 'X'], ['instagram', 'Instagram'], ['facebook', 'Facebook']].filter(([k]) => p[k]).map(([, l]) => l).join(', ')), pill(p.status)], blank: { group: 'Panelist', status: 'Draft', photo: '' }, empty: 'No speakers yet' },
      schedule: { title: 'Programme items', note: 'Any start time. Order here is the order on the website.', add: '+ Add item', item: 'item', cols: ['TIME', 'TITLE', 'SESSION LABEL', 'DESCRIPTION'], fields: [['time', 'Time'], ['title', 'Title'], ['label', 'Session label', ['Arrival', 'Ceremony', 'Keynote', 'Talk', 'Panel', 'Break', 'Workshop', 'Networking']], ['desc', 'Description', 'area']], cells: (p) => [txt(p.time, 1), txt(p.title, 1), { isText: true, text: p.label, weight: 600 }, txt(p.desc)], blank: { label: 'Talk' }, empty: 'No programme items yet' },
      who: { title: "Who's in the room cards", note: 'The four audience cards on the homepage.', add: '+ Add card', item: 'card', cols: ['TITLE', 'TEXT', "YOU'LL LEAVE WITH"], fields: [['title', 'Title'], ['text', 'Text', 'area'], ['leave', "You'll leave with"]], cells: (p) => [txt(p.title, 1), txt(p.text), txt(p.leave)], blank: {}, empty: 'No cards yet' },
      quotes: { title: 'From our team', note: 'Team quotes on the homepage.', add: '+ Add quote', item: 'quote', cols: ['NAME', 'TITLE', 'QUOTE', 'STATUS'], fields: [['name', 'Name'], ['title', 'Title'], ['quote', 'Quote', 'area'], ['status', 'Status', ['Draft', 'Published']]], cells: (p) => [txt(p.name, 1), txt(p.title), txt(p.quote), pill(p.status)], blank: { status: 'Draft' }, empty: 'No quotes yet' },
      passes: { title: 'Passes', note: 'Only open passes show on the Tickets page.', add: '+ Add pass', item: 'pass', cols: ['NAME', 'PRICE (GH₵)', 'BADGE', 'STATUS'], fields: [['name', 'Name'], ['price', 'Price (GH₵)', 'number'], ['badge', 'Badge'], ['status', 'Status', ['Open', 'Hidden']]], cells: (p) => [txt(p.name, 1), txt(p.price), txt(p.badge), pill(p.status)], blank: { price: '0', status: 'Hidden' }, empty: 'No passes yet' },
      faq: { title: 'FAQ', note: 'Questions on the Tickets page.', add: '+ Add question', item: 'question', cols: ['QUESTION', 'ANSWER', 'STATUS'], fields: [['q', 'Question'], ['a', 'Answer', 'area'], ['status', 'Status', ['Shown', 'Hidden']]], cells: (p) => [txt(p.q, 1), txt(p.a), pill(p.status)], blank: { status: 'Shown' }, empty: 'No questions yet' },
      regs: { title: 'Registrations', note: 'Sign-ups from the Tickets page. You can also add someone by hand.', add: '+ Add registration', item: 'registration', cols: ['NAME', 'EMAIL', 'PHONE', 'CATEGORY', 'ATTENDING'], fields: [['name', 'Full name'], ['email', 'Email', 'email'], ['phone', 'Phone'], ['cat', 'Category', ['Student', 'Young professional', 'Founder / entrepreneur', 'Community leader', 'Other']], ['mode', 'Attending', ['In person', 'Online']]], cells: (p) => [txt(p.name, 1), txt(p.email), txt(p.phone), txt(p.cat), txt(p.mode)], blank: { cat: 'Student', mode: 'In person' }, empty: 'No registrations yet', emptyText: 'Sign-ups from the Tickets page appear here.' },
      gallery: { title: 'Photos', note: 'Upload in the real admin; here you can add captions and choose a cover.', add: '+ Add photo', item: 'photo', cols: ['CAPTION', 'COVER', 'STATUS'], fields: [['caption', 'Caption'], ['cover', 'Cover photo', ['No', 'Yes']], ['status', 'Status', ['Shown', 'Hidden']]], cells: (p) => [txt(p.caption, 1), pill(p.cover), pill(p.status)], blank: { cover: 'No', status: 'Shown' }, empty: 'No photos yet', emptyText: 'Switch the gallery on in Homepage when photos are ready.' },
      partners: { title: 'Partners & supporters', note: 'Logos in the homepage strip and on the Sponsor page.', add: '+ Add partner', item: 'partner', cols: ['NAME', 'TYPE', 'WEBSITE', 'STATUS'], fields: [['name', 'Name'], ['type', 'Type', ['Community Partner', 'Sponsor', 'Media partner', 'Supporter']], ['link', 'Website link', 'url'], ['status', 'Status', ['Shown', 'Hidden']]], cells: (p) => [txt(p.name, 1), txt(p.type), txt(p.link), pill(p.status)], blank: { type: 'Community Partner', status: 'Shown' }, empty: 'No partners yet' },
      enquiries: { title: 'Enquiries', note: 'From the Sponsor page; each is also emailed to marketing@ummahtechfest.com.', add: '+ Add enquiry', item: 'enquiry', cols: ['NAME', 'ORGANISATION', 'EMAIL', 'INTEREST', 'STATUS'], fields: [['name', 'Contact name'], ['org', 'Organisation'], ['email', 'Email', 'email'], ['interest', 'Interested in', ['Community Partner', 'Sponsorship', 'In-kind support', 'Donation']], ['status', 'Status', ['New', 'Contacted', 'Agreed', 'Declined']]], cells: (p) => [txt(p.name, 1), txt(p.org), txt(p.email), txt(p.interest), pill(p.status === 'Agreed' ? 'Accepted' : p.status)], blank: { interest: 'Sponsorship', status: 'New' }, empty: 'No enquiries yet' },
      vroles: { title: 'Volunteer roles', note: 'Shown on the Volunteer page.', add: '+ Add role', item: 'role', cols: ['ROLE', 'STATUS'], fields: [['role', 'Role'], ['status', 'Status', ['Shown', 'Hidden']]], cells: (p) => [txt(p.role, 1), pill(p.status)], blank: { status: 'Shown' }, empty: 'No roles yet' },
      apps: { title: 'Applications', note: 'From the Volunteer page.', add: '+ Add application', item: 'application', cols: ['NAME', 'EMAIL', 'PHONE', 'ROLE', 'STATUS'], fields: [['name', 'Full name'], ['email', 'Email', 'email'], ['phone', 'Phone'], ['role', 'Preferred role', d.vroles.map((r) => r.role)], ['status', 'Status', ['New', 'Accepted', 'Declined']]], cells: (p) => [txt(p.name, 1), txt(p.email), txt(p.phone), txt(p.role), pill(p.status)], blank: { role: d.vroles[0] ? d.vroles[0].role : '', status: 'New' }, empty: 'No applications yet' },
      budget: { title: 'Budget vs actual', note: 'Spent is added up from the expenses below.', add: '+ Add budget line', item: 'budget line', cols: ['BUDGET LINE', 'PLANNED', 'SPENT', 'LEFT'], fields: [['line', 'Budget line'], ['planned', 'Planned (GH₵)', 'number']], cells: (p) => { const sp = sum(d.expenses.filter((e) => e.line === p.line), 'amount'); return [txt(p.line, 1), txt(money(p.planned)), txt(money(sp)), txt(money((parseFloat(p.planned) || 0) - sp))]; }, blank: {}, empty: 'No budget lines yet', total: () => ['Total', money(sum(d.budget, 'planned')), money(sum(d.expenses, 'amount')), money(sum(d.budget, 'planned') - sum(d.expenses, 'amount'))] },
      income: { title: 'Income', note: 'Paystack donations come in automatically on the real site.', add: '+ Add income', item: 'income', cols: ['SOURCE', 'TYPE', 'AMOUNT', 'DATE'], fields: [['source', 'From'], ['type', 'Type', ['Donation (Paystack)', 'Sponsorship', 'In-kind', 'Other']], ['amount', 'Amount (GH₵)', 'number'], ['date', 'Date', 'date']], cells: (p) => [txt(p.source, 1), txt(p.type), txt(money(p.amount)), txt(p.date)], blank: { type: 'Sponsorship' }, empty: 'No income recorded yet' },
      expenses: { title: 'Expenses', note: 'Attach a receipt for every expense.', add: '+ Add expense', item: 'expense', cols: ['ITEM', 'BUDGET LINE', 'AMOUNT', 'DATE', 'RECEIPT'], fields: [['item', 'Item'], ['line', 'Budget line', budgetNames], ['amount', 'Amount (GH₵)', 'number'], ['date', 'Date', 'date'], ['receipt', 'Receipt', ['Missing', 'Attached']]], cells: (p) => [txt(p.item, 1), txt(p.line), txt(money(p.amount)), txt(p.date), pill(p.receipt)], blank: { line: budgetNames[0] || '', receipt: 'Missing' }, empty: 'No expenses yet' },
      staff: { title: 'Staff', note: 'Invite by email and give each person a role.', add: '+ Invite staff', item: 'staff member', cols: ['NAME', 'TITLE', 'EMAIL', 'ROLE', 'STATUS'], fields: [['name', 'Full name'], ['title', 'Job title'], ['email', 'Email', 'email'], ['role', 'Role', roleNames], ['status', 'Status', ['Invited', 'Active', 'Deactivated']]], cells: (p) => [txt(p.name, 1), txt(p.title), txt(p.email), txt(p.role), pill(p.status)], blank: { role: 'Content editor', status: 'Invited' }, empty: 'No staff yet' },
      roles: { title: 'Roles', note: 'What each role can edit.', add: '+ Add role', item: 'role', cols: ['ROLE', 'CAN EDIT'], fields: [['role', 'Role name'], ['can', 'Can edit', 'area']], cells: (p) => [txt(p.role, 1), txt(p.can)], blank: {}, empty: 'No roles yet' },
      pages: { title: 'Pages', note: 'Off hides a page and its menu link.', add: '+ Add page', item: 'page', cols: ['PAGE', 'IN MENU'], fields: [['page', 'Page name'], ['menu', 'In menu', ['On', 'Off']], ['text', 'Page text (for legal pages)', 'area']], cells: (p) => [txt(p.page, 1), pill(p.menu)], blank: { menu: 'Off' }, empty: 'No pages yet' }
    };
    const VIEWS = {
      dashboard: ['Dashboard', 'Live numbers from every section.', []],
      event: ['Event details', 'Entered once and used on every page.', []],
      homepage: ['Homepage', 'Switch sections on when ready, and edit their content.', ['who', 'quotes']],
      speakers: ['Speakers', 'Add, edit or remove speakers.', ['speakers']],
      schedule: ['Schedule', 'The programme on the homepage and Schedule page.', ['schedule']],
      tickets: ['Passes & registrations', 'The free pass, FAQ and everyone who has signed up.', ['passes', 'faq', 'regs']],
      gallery: ['Gallery', 'Event photos for the Gallery page.', ['gallery']],
      sponsors: ['Sponsors & enquiries', 'Partner logos and enquiries from the Sponsor page.', ['partners', 'enquiries']],
      volunteers: ['Volunteer Portal', 'Roles and applications.', ['vroles', 'apps']],
      finance: ['Finance', 'Budget, income and expenses in GH₵. Finance role only.', ['budget', 'income', 'expenses']],
      staff: ['Staff & roles', 'Who can use the admin and what they can change.', ['staff', 'roles']],
      pages: ['Pages', 'Legal pages and which pages show in the menu.', ['pages']]
    };
    const v = st.view, out = {};
    out.nav = Object.keys(VIEWS).filter((k) => this.allowed().includes(k)).map((k) => ({ key: k, label: VIEWS[k][0], current: k === v ? 'page' : 'false', bg: k === v ? 'rgba(168,224,10,0.18)' : 'transparent', color: k === v ? '#A8E00A' : '#FFFFFF', bar: k === v ? '#A8E00A' : 'transparent', pick: () => this.setState({ view: k }) }));
    Object.keys(VIEWS).forEach((k) => { out['is_' + k] = k === v; });
    out.viewTitle = VIEWS[v][0]; out.viewSub = VIEWS[v][1];
    const setData = (key, list) => this.setState({ data: Object.assign({}, this.state.data, { [key]: list }) });
    const setForm = (key, f) => this.setState({ forms: Object.assign({}, this.state.forms, { [key]: f }) });
    out.panels = VIEWS[v][2].map((key) => {
      const c = C[key], list = d[key], f = st.forms[key];
      return {
        title: c.title, note: c.note, addLabel: c.add,
        openAdd: () => setForm(key, { editing: null, values: Object.assign({}, c.blank) }),
        formOpen: !!f, formTitle: f && f.editing ? 'Edit ' + c.item : 'New ' + c.item, saveLabel: f && f.editing ? 'Save changes' : 'Add ' + c.item,
        fields: c.fields.map(([k, label, kind]) => {
          const isSel = Array.isArray(kind), isArea = kind === 'area';
          return { id: key + '_' + k, label, value: f ? (f.values[k] ?? '') : '', basis: isArea ? '100%' : '200px', isSelect: isSel, isArea, isInput: !isSel && !isArea, type: (!isSel && !isArea && kind) ? kind : 'text', options: isSel ? kind : [], set: (e) => setForm(key, Object.assign({}, this.state.forms[key], { values: Object.assign({}, this.state.forms[key].values, { [k]: e.target.value }) })) };
        }),
        save: () => {
          const fm = this.state.forms[key], first = c.fields[0][0];
          if (!String(fm.values[first] || '').trim()) { this.flash('Please fill in ' + c.fields[0][1].toLowerCase()); return; }
          const cur = this.state.data[key];
          const next = fm.editing ? cur.map((x) => x.id === fm.editing ? Object.assign({}, x, fm.values) : x) : cur.concat([Object.assign({ id: Math.random().toString(36).slice(2) }, fm.values)]);
          this.setState({ data: Object.assign({}, this.state.data, { [key]: next }), forms: Object.assign({}, this.state.forms, { [key]: null }) });
          this.flash(fm.editing ? 'Changes saved' : c.item.charAt(0).toUpperCase() + c.item.slice(1) + ' added');
          if (key === 'speakers') this.syncSpeakers(next);
        },
        cancel: () => setForm(key, null),
        cols: c.cols,
        rows: list.map((p) => ({ cells: c.cells(p), edit: () => setForm(key, { editing: p.id, values: Object.assign({}, p) }), remove: () => { const rest = this.state.data[key].filter((x) => x.id !== p.id); setData(key, rest); this.flash(c.item.charAt(0).toUpperCase() + c.item.slice(1) + ' removed'); if (key === 'speakers') this.syncSpeakers(rest); } })),
        empty: list.length === 0, emptyTitle: c.empty, emptyText: c.emptyText || 'Click “' + c.add + '” to add one.',
        hasTotal: !!c.total && list.length > 0, total: c.total ? c.total() : []
      };
    });
    const inPerson = d.regs.filter((r) => r.mode === 'In person').length;
    const kp = {
      dashboard: [['REGISTRATIONS', d.regs.length], ['IN PERSON / ONLINE', inPerson + ' / ' + (d.regs.length - inPerson)], ['SPEAKERS PUBLISHED', d.speakers.filter((s) => s.status === 'Published').length], ['VOLUNTEER APPLICATIONS', d.apps.length], ['SPONSOR ENQUIRIES', d.enquiries.length]],
      finance: [['BUDGET', money(sum(d.budget, 'planned'))], ['INCOME RECEIVED', money(sum(d.income, 'amount'))], ['SPENT', money(sum(d.expenses, 'amount'))], ['LEFT IN BUDGET', money(sum(d.budget, 'planned') - sum(d.expenses, 'amount'))]]
    };
    out.showKpis = !!kp[v]; out.kpis = (kp[v] || []).map(([label, value]) => ({ label, value: String(value) }));
    const SECTIONS = [['Hero', 'Headline, intro, date pill, buttons, photo', true], ['Partners & Supporters strip', 'Off until the first partner logo is added', false], ["Who's in the room", 'Four audience cards (edit below)', true], ['Speakers', 'From Speakers', true], ['Programme', 'From Schedule', true], ['Free pass', 'From Passes', true], ['From our team', 'Team quotes (edit below)', true], ["Past events (You've already missed)", 'Switch on after the event', false], ['Gallery strip', 'Switch on when photos are uploaded', false], ['Build it with us', 'Sponsor, Speak, Volunteer', true], ['Online attendance note', 'Off until the streaming link exists', false], ['Newsletter signup', 'In the footer', true]];
    out.sections = SECTIONS.map(([name, note, def], i) => { const on = st.sw[i] ?? def; return { name, note, on: on ? 'true' : 'false', label: on ? 'ON' : 'OFF', labelColor: on ? '#4F7A00' : '#6a7470', track: on ? '#A8E00A' : '#C9CEC4', justify: on ? 'flex-end' : 'flex-start', toggle: () => { this.setState({ sw: Object.assign({}, this.state.sw, { [i]: !on }) }); this.flash(name + (on ? ' switched off' : ' switched on')); } }; });
    out.ev = st.ev; out.evset = {};
    Object.keys(st.ev).forEach((k) => { out.evset[k] = (e) => this.setState({ ev: Object.assign({}, this.state.ev, { [k]: e.target.value }) }); });
    out.saveEvent = () => this.flash('Event details saved');
    const CHECK = ['Add MC and panel moderator', 'Upload hero photo', 'Add partner logos', 'Add the online streaming link', 'Publish Code of Conduct and Privacy Policy'];
    out.checklist = CHECK.map((label, i) => ({ label, done: !!st.done[i], toggle: () => this.setState({ done: Object.assign({}, this.state.done, { [i]: !this.state.done[i] }) }) }));
    out.daysLeft = Math.max(0, Math.ceil((new Date('2027-01-15T13:30:00Z') - new Date()) / 86400000));
    out.hasToast = !!st.toast; out.toast = st.toast;
    return out;
  }
  render() {
    const v = this.renderVals()
    const D = '#0F3B2E', G = '#A8E00A', T = '#4F7A00', OW = '#F2F3EC', TX = '#3a4a44'
    const cut = (n) => `polygon(0 0, 100% 0, 100% calc(100% - ${n}px), calc(100% - ${n}px) 100%, 0 100%)`
    const H = "'Space Grotesk', sans-serif"
    const card = { background: '#FFFFFF', clipPath: cut(20), padding: 24 }
    const b1 = { background: G, color: D, border: 0, fontWeight: 700, fontSize: 14, padding: '12px 18px', clipPath: cut(10), cursor: 'pointer', fontFamily: 'inherit' }
    const b2 = { background: '#FFFFFF', color: D, border: `1.5px solid ${D}`, fontWeight: 700, fontSize: 14, padding: '10px 16px', cursor: 'pointer', fontFamily: 'inherit' }
    const sm = { background: 'none', border: '1px solid rgba(15,59,46,0.25)', color: D, fontSize: 13, fontWeight: 600, padding: '7px 12px', cursor: 'pointer', fontFamily: 'inherit' }
    const rm = { background: 'none', border: '1px solid #B3261E', color: '#B3261E', fontSize: 13, fontWeight: 600, padding: '7px 12px', cursor: 'pointer', fontFamily: 'inherit' }
    const inp = { padding: '12px 14px', border: '1px solid rgba(15,59,46,0.2)', background: '#FFFFFF', color: D, fontSize: 14, fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' }
    const th = { textAlign: 'left', padding: '12px 14px', fontSize: 12, letterSpacing: 1, color: TX, fontWeight: 700, borderBottom: '1px solid rgba(15,59,46,0.12)' }
    const td = { padding: '13px 14px', borderBottom: '1px solid rgba(15,59,46,0.08)', fontSize: 14, verticalAlign: 'middle' }
    const evFields = [['name', 'Event name'], ['theme', 'Theme'], ['date', 'Date'], ['time', 'Time'], ['venue', 'Venue'], ['city', 'City'], ['reg', 'Registration link'], ['donate', 'Donation link'], ['email', 'Email'], ['phones', 'Phone numbers'], ['social', 'Social handle'], ['facebook', 'Facebook link'], ['whatsapp', 'WhatsApp community link'], ['instagram', 'Instagram link'], ['tiktok', 'TikTok link'], ['linkedin', 'LinkedIn link'], ['mission', 'Mission line']]
    return (
      <div className="rd rd-admin" style={{ fontFamily: 'Inter, system-ui, sans-serif', color: D, background: OW, width: '100%', minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}>
        <aside style={{ flex: '0 1 260px', minWidth: 220, background: D, color: '#FFFFFF', padding: '24px 16px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <img src={logo} alt="Ummah Tech Fest admin" style={{ height: 44, width: 'auto', alignSelf: 'flex-start', margin: '0 8px 24px' }} />
          {v.nav.map((n) => (
            <button key={n.label} type="button" className="anav" onClick={n.pick} aria-current={n.current === 'page' ? 'page' : undefined} style={{ textAlign: 'left', background: n.bg, color: n.color, border: 0, borderLeft: `4px solid ${n.bar}`, padding: '12px 14px', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{n.label}</button>
          ))}
          <div style={{ marginTop: 'auto', padding: '16px 8px 0', borderTop: '1px solid rgba(255,255,255,0.12)', fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>Signed in as <strong style={{ color: '#FFFFFF' }}>{this.props.user.name}</strong><br />{this.props.user.role}<br /><button type="button" className="anav" onClick={this.props.onSignOut} style={{ marginTop: 12, background: 'transparent', color: '#A8E00A', border: '1px solid rgba(168,224,10,0.5)', padding: '8px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Sign out</button></div>
        </aside>
        <main style={{ flex: '999 1 640px', minWidth: 0, padding: '36px 40px', boxSizing: 'border-box' }}>
          <p role="note" style={{ margin: '0 0 20px', background: '#FFF8D6', color: '#5a4b00', padding: '10px 14px', fontSize: 13, fontWeight: 600 }}>{cmsUrl ? 'Speaker changes save to the website. Other sections are a preview until they are connected.' : 'Preview of the admin design. Changes are not saved until the CMS is connected (VITE_CMS_API_URL).'}</p>
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ margin: 0, fontFamily: H, fontSize: 34, letterSpacing: '-0.5px' }}>{v.viewTitle}</h1>
            <p style={{ margin: '6px 0 0', color: TX, fontSize: 15 }}>{v.viewSub}</p>
          </div>
          {v.showKpis && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16, marginBottom: 20 }}>
              {v.kpis.map((k) => (
                <div key={k.label} style={card}><p style={{ margin: 0, fontSize: 12, letterSpacing: 1.5, fontWeight: 700, color: TX }}>{k.label}</p><p style={{ margin: '10px 0 0', fontFamily: H, fontSize: 32 }}>{k.value}</p></div>
              ))}
            </div>
          )}
          {v.is_dashboard && (
            <>
              <div style={{ background: D, color: '#FFFFFF', clipPath: cut(24), padding: '28px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap', marginBottom: 20 }}>
                <div><p style={{ margin: 0, color: G, fontSize: 12, letterSpacing: 2, fontWeight: 700 }}>COUNTDOWN</p><p style={{ margin: '8px 0 0', fontFamily: H, fontSize: 40 }}>{v.daysLeft} days to go</p></div>
                <p style={{ margin: 0, maxWidth: 420, color: 'rgba(255,255,255,0.8)', fontSize: 15, lineHeight: 1.6 }}>{v.ev.name} · {v.ev.theme} · {v.ev.venue}</p>
              </div>
              <div style={card}>
                <h2 style={{ margin: '0 0 14px', fontFamily: H, fontSize: 20 }}>Before launch</h2>
                {v.checklist.map((c) => (
                  <label key={c.label} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', fontSize: 14, cursor: 'pointer' }}><input type="checkbox" checked={c.done} onChange={c.toggle} style={{ width: 18, height: 18, accentColor: T }} />{c.label}</label>
                ))}
              </div>
            </>
          )}
          {v.is_event && (
            <div style={card}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                {evFields.map(([k, l]) => (
                  <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><label htmlFor={`ev_${k}`} style={{ fontWeight: 600, fontSize: 13 }}>{l}</label><input id={`ev_${k}`} type="text" value={v.ev[k] || ''} onChange={v.evset[k]} style={inp} /></div>
                ))}
              </div>
              <div style={{ marginTop: 20 }}><button type="button" className="abtn" onClick={v.saveEvent} style={b1}>Save changes</button></div>
            </div>
          )}
          {v.is_homepage && (
            <div style={{ ...card, marginBottom: 20 }}>
              <h2 style={{ margin: '0 0 6px', fontFamily: H, fontSize: 20 }}>Sections</h2>
              <p style={{ margin: '0 0 10px', color: TX, fontSize: 14 }}>Off hides a section completely on the website.</p>
              {v.sections.map((sec) => (
                <div key={sec.name} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 4px', borderBottom: '1px solid rgba(15,59,46,0.08)', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 260px' }}><p style={{ margin: 0, fontWeight: 700, fontSize: 15 }}>{sec.name}</p><p style={{ margin: '3px 0 0', color: TX, fontSize: 13 }}>{sec.note}</p></div>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: sec.labelColor }}>{sec.label}</span>
                  <button type="button" role="switch" aria-checked={sec.on === 'true'} aria-label={sec.name} onClick={sec.toggle} style={{ width: 52, height: 30, border: 0, padding: 3, cursor: 'pointer', background: sec.track, display: 'flex', justifyContent: sec.justify }}><span style={{ width: 24, height: 24, background: '#FFFFFF', display: 'block' }}></span></button>
                </div>
              ))}
            </div>
          )}
          {v.panels.map((pn) => (
            <div key={pn.title} style={{ ...card, marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                <div><h2 style={{ margin: 0, fontFamily: H, fontSize: 20 }}>{pn.title}</h2><p style={{ margin: '4px 0 0', color: TX, fontSize: 13 }}>{pn.note}</p></div>
                <button type="button" className="abtn" onClick={pn.openAdd} style={b1}>{pn.addLabel}</button>
              </div>
              {pn.formOpen && (
                <div style={{ background: OW, borderTop: `4px solid ${G}`, padding: 20, marginBottom: 16 }}>
                  <p style={{ margin: '0 0 14px', fontWeight: 700, fontSize: 16 }}>{pn.formTitle}</p>
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                    {pn.fields.map((f) => (
                      <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: `1 1 ${f.basis}` }}>
                        <label htmlFor={f.id} style={{ fontWeight: 600, fontSize: 13 }}>{f.label}</label>
                        {f.isInput && <input id={f.id} type={f.type} value={f.value} onChange={f.set} style={inp} />}
                        {f.isArea && <textarea id={f.id} rows={3} value={f.value} onChange={f.set} style={{ ...inp, resize: 'vertical' }}></textarea>}
                        {f.isSelect && <select id={f.id} value={f.value} onChange={f.set} style={inp}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>}
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}><button type="button" className="abtn" onClick={pn.save} style={b1}>{pn.saveLabel}</button><button type="button" className="abtn2" onClick={pn.cancel} style={b2}>Cancel</button></div>
                </div>
              )}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr>{pn.cols.map((c) => <th key={c} style={th}>{c}</th>)}<th style={th}></th></tr></thead>
                  <tbody>
                    {pn.rows.map((r, ri) => (
                      <tr key={ri}>
                        {r.cells.map((cell, ci) => (
                          <td key={ci} style={td}>
                            {cell.isImg && <img src={cell.img} alt="" style={{ width: 44, height: 44, objectFit: 'cover', display: 'block', outline: `2px solid ${G}`, outlineOffset: 2 }} />}
                            {cell.isInitials && <div style={{ width: 44, height: 44, background: '#E3E6DD', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>{cell.text}</div>}
                            {cell.isPill && <span style={{ background: cell.pillBg, color: D, fontSize: 11, fontWeight: 700, letterSpacing: 1, padding: '5px 10px', clipPath: cut(6) }}>{cell.text}</span>}
                            {cell.isText && <span style={{ fontWeight: cell.weight }}>{cell.text}</span>}
                          </td>
                        ))}
                        <td style={{ ...td, whiteSpace: 'nowrap', textAlign: 'right' }}><button type="button" className="abtn2" onClick={r.edit} style={sm}>Edit</button> <button type="button" className="abtn2" onClick={r.remove} style={rm}>Remove</button></td>
                      </tr>
                    ))}
                    {pn.hasTotal && <tr>{pn.total.map((t, i) => <td key={i} style={{ padding: '13px 14px', fontWeight: 700, fontSize: 14 }}>{t}</td>)}<td></td></tr>}
                  </tbody>
                </table>
              </div>
              {pn.empty && <div style={{ border: '2px dashed rgba(15,59,46,0.2)', padding: 28, textAlign: 'center', marginTop: 12 }}><p style={{ margin: 0, fontWeight: 700 }}>{pn.emptyTitle}</p><p style={{ margin: '6px 0 0', color: TX, fontSize: 14 }}>{pn.emptyText}</p></div>}
            </div>
          ))}
        </main>
        {v.hasToast && <div role="status" style={{ position: 'fixed', right: 24, bottom: 24, background: D, color: G, fontWeight: 700, padding: '14px 20px', clipPath: cut(10), zIndex: 10 }}>{v.toast}</div>}
      </div>
    )
  }
}

function AdminPage() {
  const [session, setSession] = useState(() => getSession())
  if (!session) return <AdminLogin onSignedIn={setSession} />
  return <AdminPreview user={session.user} token={session.token} onSignOut={() => { signOut(); setSession(null) }} />
}

export default AdminPage
