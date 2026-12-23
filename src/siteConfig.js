// Site-wide settings for Ummah Tech Fest 2027.
// Until the admin (CMS) is connected, change these values here.
// A section set to false is hidden completely (no "coming soon" text).
const site = {
  event: {
    name: 'Ummah Tech Fest 2027',
    theme: 'The Future of Work with AI',
    date: 'Friday 15 January 2027',
    time: '1:30 – 4:00 PM GMT',
    venue: 'Accra AI Community Centre (AICC)',
    city: 'Accra, Ghana',
    registrationLink: 'https://luma.com/vzal9hm4',
    donationLink: 'https://paystack.shop/pay/ummahtechfest',
    email: 'marketing@ummahtechfest.com',
    phones: ['+233 24 086 3405', '+233 20 491 0490'],
  },
  social: {
    facebook: 'https://www.facebook.com/share/1AKAmdwoEG/',
    whatsapp: 'https://chat.whatsapp.com/FvtypTb38Ha6o5Z9n6nzOz',
    instagram: 'https://www.instagram.com/ummahtechfest',
    tiktok: 'https://www.tiktok.com/@ummahtechfest',
    linkedin: 'https://lnkd.in/p/dguNKWZe',
  },
  // Homepage section switches (first edition: switch these on when ready)
  sections: {
    partners: false,   // on once the first partner logo is added
    pastEvents: false, // on after the event
    gallery: false,    // on when event photos are uploaded
  },
}

export default site
