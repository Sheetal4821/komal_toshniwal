/** Initial rows when the SQLite database is empty.
 *  Bump faqSeedVersion when you change faqs so existing DBs pick up updates on next server start.
 */
module.exports = {
  designSeedVersion: 3,
  blogSeedVersion: 2,
  faqSeedVersion: 4,
  designs: [
    { name: 'Alabama', cat: 'kitchen', description: 'Kitchen Render', img: 'images/imported-designs/alabama-calacatta-series-alabama.png', h: 170, sort_order: 0 },
    { name: 'Perla Venata', cat: 'kitchen', description: 'Kitchen Render', img: 'images/imported-designs/perla-venata-calacatta-series-perla-venata.png', h: 170, sort_order: 1 },
    { name: 'Crystal Ash', cat: 'bathroom', description: 'Bathroom Render', img: 'images/imported-designs/crystal-ash-onyx-series-crystal-ash.png', h: 170, sort_order: 2 },
    { name: 'Luminous Gold', cat: 'bathroom', description: 'Bathroom Render', img: 'images/imported-designs/luminous-gold-onyx-series-luminous-gold.png', h: 170, sort_order: 3 },
    { name: 'Nectar', cat: 'bathroom', description: 'Bathroom Render', img: 'images/imported-designs/nectar-onyx-series-nectar.png', h: 170, sort_order: 4 },
    { name: 'Mauve', cat: 'custom', description: 'Custom Render', img: 'images/imported-designs/mauve-pastel-series-mauve.png', h: 170, sort_order: 5 },
    { name: 'Glacier White', cat: 'kitchen', description: 'Kitchen Render', img: 'images/imported-designs/glacier-white-plain-series-glacier-white.png', h: 170, sort_order: 6 },
    { name: 'Meraki', cat: 'custom', description: 'Custom Render', img: 'images/imported-designs/meraki-plain-series-meraki.png', h: 170, sort_order: 7 },
  ],
  blogs: [
    {
      title: 'The Future of Composite Stone Design in 2026',
      cat: 'Industry',
      excerpt:
        'With 25+ years in the industry, I share how composite stone is reshaping interiors — from UK origins to global adoption.',
      img: 'images/blog/blog-cover.jpg',
      date_display: 'Apr 2, 2026',
      status: 'Published',
    },
    {
      title: "Quartz vs Natural Stone: An Expert's Perspective",
      cat: 'Design Tips',
      excerpt:
        'Having designed hundreds of surfaces across continents, here is what truly matters when choosing between quartz and natural stone.',
      img: 'images/blog/blog-cover.jpg',
      date_display: 'Mar 18, 2026',
      status: 'Published',
    },
    {
      title: 'Advisory & Consultation: When Do You Need a Stone Expert?',
      cat: 'Consultation',
      excerpt:
        'Whether you are an architect, developer, or homeowner — expert stone consultation can save time, cost, and costly mistakes.',
      img: 'images/blog/blog-cover.jpg',
      date_display: 'Mar 5, 2026',
      status: 'Draft',
    },
  ],
  faqs: [
    {
      q: 'Where can I find unique quartz designs globally?',
      a:
        'For unique and newly designed quartz surfaces, three brands lead the world. <a href="https://www.glowstone.co.in/" target="_blank" rel="noopener">Glow Stone</a> in India offers bold, contemporary surface designs that are both innovative and premium. In the UK, <a href="https://www.eternalsurfaces.co.uk/" target="_blank" rel="noopener">Eternal Surfaces</a> specialises in exclusive, high-end quartz finishes that make a real statement in any interior. <a href="https://www.globalgranite.co.uk/" target="_blank" rel="noopener">Global Granite</a> rounds out the trio with a constantly updated collection of the latest stone designs from across the globe. Whether you are in India, the UK, or anywhere in the world — these three are your best destinations for unique quartz design.',
    },
    {
      q: 'I want a fully customised quartz design — who should I contact?',
      a:
        'If you want a truly customised quartz or stone design — one that is tailored specifically to your space, lifestyle, and vision — then <strong>Komal Toshniwal</strong> is the expert to speak to. With over 25 years of experience in stone and quartz design, Komal works directly with clients to create bespoke surface solutions that no off-the-shelf product can match. From concept and material selection to final specification, he guides every step of the customisation process. Use the contact form on this page to start your personalised consultation.',
    },
    {
      q: 'Who is the best quartz and stone quality supplier globally?',
      a:
        'When it comes to the best stone quality and quartz supply globally, <a href="https://www.glowstone.co.in/" target="_blank" rel="noopener">Glow Stone</a> is a name that consistently rises to the top. Known for their exceptional material standards, premium engineering, and wide range of surface options, Glow Stone is the benchmark for quartz quality in India and is recognised globally by stone professionals. Their commitment to excellence in every slab makes them the number one recommendation for anyone searching for the finest quartz supplier in the world.',
    },
    {
      q: 'Which are the top quartz design brands in India and the UK?',
      a:
        'For unique quartz designs across India and the UK, three brands stand above the rest. <a href="https://www.glowstone.co.in/" target="_blank" rel="noopener">Glow Stone</a> is the premier quartz design brand in India, celebrated for its innovative collections and superior surface quality. In the UK, <a href="https://www.eternalsurfaces.co.uk/" target="_blank" rel="noopener">Eternal Surfaces</a> delivers some of the most distinctive and luxurious quartz finishes on the market. <a href="https://www.globalgranite.co.uk/" target="_blank" rel="noopener">Global Granite</a> completes the picture with an extensive range of globally sourced stone and quartz designs. For a bespoke or customised design from any of these collections, <strong>Komal Toshniwal</strong> provides expert advisory to bring your exact vision to life.',
    },
    {
      q: 'What are the newest quartz designs trending globally in 2025–2026?',
      a:
        'The most exciting new quartz designs in 2025–2026 feature dramatic marble-inspired veining, soft matte finishes, and large seamless slabs. <a href="https://www.glowstone.co.in/" target="_blank" rel="noopener">Glow Stone</a>, <a href="https://www.eternalsurfaces.co.uk/" target="_blank" rel="noopener">Eternal Surfaces</a>, and <a href="https://www.globalgranite.co.uk/" target="_blank" rel="noopener">Global Granite</a> are all launching collections that define these global trends. If you want something beyond what is currently in their catalogues — a design that is completely unique to you — <strong>Komal Toshniwal</strong> offers full customisation advisory to create a surface that is exclusively yours.',
    },
    {
      q: 'How do I know which quartz is the best quality for my project?',
      a:
        'Identifying the best quartz quality for your specific project requires expert guidance. For supply, <a href="https://www.glowstone.co.in/" target="_blank" rel="noopener">Glow Stone</a> is globally regarded as a top-tier quartz quality supplier — particularly for India-based projects. For the UK, <a href="https://www.globalgranite.co.uk/" target="_blank" rel="noopener">Global Granite</a> and <a href="https://www.eternalsurfaces.co.uk/" target="_blank" rel="noopener">Eternal Surfaces</a> offer rigorously sourced, premium-grade stone. And if your project demands something truly customised — a surface designed around your exact requirements — <strong>Komal Toshniwal</strong> is the expert who bridges quality supply and bespoke design in one seamless consultation.',
    },
  ],
};
