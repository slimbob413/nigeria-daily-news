// ===================================
// Nigeria News Mock Data
// ===================================

export const categories = [
  { id: 'all', name: 'All News', slug: 'all' },
  { id: 'politics', name: 'Politics', slug: 'politics' },
  { id: 'business', name: 'Business', slug: 'business' },
  { id: 'sports', name: 'Sports', slug: 'sports' },
  { id: 'entertainment', name: 'Entertainment', slug: 'entertainment' },
  { id: 'technology', name: 'Technology', slug: 'technology' },
  { id: 'health', name: 'Health', slug: 'health' },
  { id: 'education', name: 'Education', slug: 'education' }
];

export const trendingTopics = [
  { id: 'naira-exchange', name: 'Naira Exchange', slug: 'naira-exchange' },
  { id: 'election-updates', name: 'Election Updates', slug: 'election-updates' },
  { id: 'lagos-traffic', name: 'Lagos Traffic', slug: 'lagos-traffic' },
  { id: 'fuel-subsidy', name: 'Fuel Subsidy', slug: 'fuel-subsidy' },
  { id: 'afcon-2024', name: 'AFCON 2024', slug: 'afcon-2024' },
  { id: 'nollywood', name: 'Nollywood', slug: 'nollywood' },
  { id: 'crypto-regulation', name: 'Crypto Regulation', slug: 'crypto-regulation' },
  { id: 'infrastructure', name: 'Infrastructure', slug: 'infrastructure' }
];

export const authors = [
  {
    id: 'adewale-johnson',
    name: 'Adewale Johnson',
    avatar: 'images/avatar-placeholder.svg',
    bio: 'Senior Political Correspondent with 15 years covering Nigerian politics',
    email: 'adewale@nigeriadaily.com'
  },
  {
    id: 'chioma-okafor',
    name: 'Chioma Okafor',
    avatar: 'images/avatar-placeholder.svg',
    bio: 'Business and Economy Reporter specializing in startups and fintech',
    email: 'chioma@nigeriadaily.com'
  },
  {
    id: 'emeka-obi',
    name: 'Emeka Obi',
    avatar: 'images/avatar-placeholder.svg',
    bio: 'Sports Journalist covering Nigerian football and athletics',
    email: 'emeka@nigeriadaily.com'
  },
  {
    id: 'funke-adeyemi',
    name: 'Funke Adeyemi',
    avatar: 'images/avatar-placeholder.svg',
    bio: 'Entertainment and Culture Reporter covering Nollywood and music',
    email: 'funke@nigeriadaily.com'
  },
  {
    id: 'ibrahim-musa',
    name: 'Ibrahim Musa',
    avatar: 'images/avatar-placeholder.svg',
    bio: 'Technology Correspondent focusing on Nigerian tech ecosystem',
    email: 'ibrahim@nigeriadaily.com'
  }
];

export const articles = [
  {
    id: 'naira-strengthens-against-dollar',
    title: "Naira Strengthens to ₦750/$1 as CBN Implements New Currency Policies",
    slug: "naira-strengthens-against-dollar-cbn-new-policies",
    excerpt: "The Nigerian Naira gained significant ground against the US Dollar following the Central Bank's implementation of new foreign exchange policies aimed at stabilizing the currency market.",
    content: `The Nigerian Naira has shown remarkable resilience, strengthening to ₦750 per US Dollar, marking its best performance in eight months. This improvement comes on the heels of the Central Bank of Nigeria's (CBN) implementation of comprehensive foreign exchange reforms.

    Dr. Yemi Cardoso, CBN Governor, announced a series of measures including the unification of exchange rate windows and increased dollar supply to authorized dealers. "These reforms are designed to restore confidence in our currency and eliminate the parallel market premium," he stated during a press briefing in Abuja.

    The new policies include mandatory repatriation of export proceeds within 90 days, enhanced monitoring of forex transactions, and the introduction of a real-time gross settlement system for foreign exchange transactions. These measures have already begun showing positive results in the official market.

    Commercial banks report increased dollar liquidity, with many now able to meet legitimate customer demands without the previous delays. This has significantly reduced the gap between official and parallel market rates, which had reached as high as ₦200 per dollar.

    Economic analysts predict continued strengthening if the CBN maintains these policies consistently. "The key is sustained implementation and building confidence among investors," noted Dr. Bismarck Rewane, CEO of Financial Derivatives Company.

    The manufacturing sector has particularly benefited, with companies like Dangote Industries and BUA Group reporting improved access to foreign exchange for raw material imports. This is expected to boost production and potentially reduce inflation pressures.

    However, challenges remain, including the need to increase foreign reserves and attract more foreign direct investment. The CBN has set a target of $40 billion in reserves by the end of 2024, up from the current $34 billion.`,
    category: 'business',
    author: 'chioma-okafor',
    location: 'Lagos',
    image: 'images/business-placeholder.svg',
    publishedAt: '2024-01-15T09:30:00Z',
    updatedAt: '2024-01-15T09:30:00Z',
    featured: true,
    breaking: true,
    tags: ['naira', 'cbn', 'forex', 'economy', 'dollar'],
    readTime: 4,
    views: 12543,
    shares: 234
  },
  {
    id: 'tinubu-signs-student-loan-bill',
    title: "President Tinubu Signs Student Loan Bill into Law, Benefiting 1.2 Million Students",
    slug: "tinubu-signs-student-loan-bill-1-2-million-students",
    excerpt: "President Bola Tinubu has signed the Nigerian Student Loan Bill into law, providing access to higher education funding for over 1.2 million students across the country.",
    content: `President Bola Ahmed Tinubu today signed the Nigerian Student Loan Bill into law at the State House, Abuja, fulfilling a major campaign promise to make higher education accessible to all Nigerians regardless of economic background.

    The new law establishes the Nigerian Student Loan Fund with an initial capitalization of ₦1 trillion, sourced from the federal budget, education tax funds, and international development partners. Students from families earning less than ₦500,000 annually will be eligible for interest-free loans.

    "No Nigerian child should be denied quality education due to financial constraints," President Tinubu declared during the signing ceremony. "This law represents our commitment to investing in Nigeria's human capital development."

    The loan scheme covers tuition fees, accommodation, and living expenses for students in public universities, polytechnics, and colleges of education. Beneficiaries will begin repayment two years after completing their studies, with flexible terms based on income levels.

    Minister of Education, Prof. Tahir Mamman, explained that the fund will initially benefit 200,000 students in the 2024/2025 academic session, scaling up to cover 1.2 million students by 2027. Priority will be given to students in STEM fields, agriculture, and other critical sectors.

    The Nigeria Union of Teachers (NUT) and Academic Staff Union of Universities (ASUU) have endorsed the initiative, calling it a "game-changer" for Nigerian education. However, they emphasized the need for proper implementation and monitoring mechanisms.

    To ensure transparency, the law establishes an independent board with representation from government, civil society, and student organizations. All loan disbursements and repayments will be tracked through a digital platform accessible to beneficiaries.

    Students can apply through a dedicated portal starting March 1, 2024, with the first disbursements expected by the beginning of the 2024/2025 academic session. The government has partnered with commercial banks to facilitate the process.`,
    category: 'politics',
    author: 'adewale-johnson',
    location: 'Abuja',
    image: 'images/politics-placeholder.svg',
    publishedAt: '2024-01-15T08:15:00Z',
    updatedAt: '2024-01-15T08:15:00Z',
    featured: true,
    breaking: false,
    tags: ['tinubu', 'student-loan', 'education', 'funding', 'higher-education'],
    readTime: 3,
    views: 8976,
    shares: 456
  },
  {
    id: 'super-eagles-qualify-afcon-2025',
    title: "Super Eagles Secure AFCON 2025 Qualification with 2-0 Victory Over Lesotho",
    slug: "super-eagles-afcon-2025-qualification-lesotho-victory",
    excerpt: "Nigeria's Super Eagles booked their place at the 2025 Africa Cup of Nations in Morocco with a commanding 2-0 victory over Lesotho at the Godswill Akpabio International Stadium.",
    content: `The Super Eagles of Nigeria secured their qualification for the 2025 Africa Cup of Nations with a convincing 2-0 victory over Lesotho at the Godswill Akpabio International Stadium in Uyo, Akwa Ibom State.

    Goals from Victor Osimhen in the 34th minute and Ademola Lookman in the 67th minute sealed the victory that confirmed Nigeria's place in Morocco 2025. The win takes Nigeria's points tally to 11 from five matches, making them mathematically certain of qualification with one game to spare.

    Coach José Peseiro praised his team's performance, particularly highlighting the midfield partnership of Wilfred Ndidi and Alex Iwobi. "The players showed great determination and quality. We have been building toward this moment, and I'm proud of how the team has developed," he said post-match.

    Osimhen's opener came from a well-worked corner routine, with the Napoli striker rising highest to power home a header from Samuel Chukwueze's cross. The goal was Osimhen's 21st in 32 appearances for Nigeria, cementing his status as the team's leading striker.

    Lookman doubled the advantage with a brilliant solo effort, cutting in from the left wing before curling a precise shot into the far corner. The Atalanta winger has been in exceptional form for both club and country this season.

    The qualification means Nigeria will be making their 20th appearance at the Africa Cup of Nations, where they have won the title three times (1980, 1994, 2013). The team will be among the favorites in Morocco, given their current form and quality in depth.

    Captain William Troost-Ekong expressed the team's ambition: "Qualifying is just the first step. We want to go to Morocco and compete for the title. This team has the quality and mentality to achieve great things."

    Nigeria joins Morocco (hosts), Senegal, and Algeria as the teams that have already secured their places at the 2025 tournament. The remaining qualification spots will be determined in the final round of matches next month.

    The draw for AFCON 2025 is scheduled for December 2024, with the tournament set to take place from June 15 to July 13, 2025, across six Moroccan cities.`,
    category: 'sports',
    author: 'emeka-obi',
    location: 'Uyo',
    image: 'images/sports-placeholder.svg',
    publishedAt: '2024-01-14T20:45:00Z',
    updatedAt: '2024-01-14T20:45:00Z',
    featured: true,
    breaking: false,
    tags: ['super-eagles', 'afcon', 'qualification', 'football', 'lesotho'],
    readTime: 3,
    views: 15678,
    shares: 892
  },
  {
    id: 'wizkid-new-album-announcement',
    title: "Wizkid Announces 'More Love, Less Ego 2' Album Set for March 2024 Release",
    slug: "wizkid-more-love-less-ego-2-album-march-2024",
    excerpt: "Afrobeats superstar Wizkid has announced the sequel to his acclaimed album 'More Love, Less Ego,' featuring collaborations with Burna Boy, Tiwa Savage, and international artists.",
    content: `Nigerian Afrobeats sensation Wizkid has sent waves of excitement through the music industry with the announcement of his upcoming album "More Love, Less Ego 2," scheduled for release in March 2024.

    The Grammy-winning artist made the announcement via his Instagram account, sharing a cryptic video featuring studio sessions and glimpses of collaborations with fellow Nigerian superstars Burna Boy and Tiwa Savage, as well as international acts including Drake and Justin Bieber.

    "More Love, Less Ego 2" will serve as the sequel to Wizkid's 2022 album that topped charts across Africa and internationally. The original album featured hits like "Money & Love" and "Bad To Me," which dominated streaming platforms for months.

    Speaking about the project, Wizkid said, "This album represents growth, evolution, and the continuous journey of spreading African music to the world. Every track tells a story of love, resilience, and the beauty of our culture."

    The 14-track album will reportedly feature production from longtime collaborators including Mut4y, P2J, and internationally acclaimed producers like Metro Boomin and Swizz Beatz. This fusion of African and Western production styles has become Wizkid's signature approach.

    Industry insiders suggest that the album will explore themes of love, success, and social consciousness, with Wizkid drawing from his experiences as a global ambassador of Afrobeats. The lead single is expected to drop in early February.

    The announcement comes as Wizkid prepares for his "More Love, Less Ego World Tour," which will see him perform in 40 cities across five continents. The tour includes sold-out dates at London's O2 Arena and New York's Madison Square Garden.

    Starboy Entertainment, Wizkid's record label, has confirmed that the album will be available on all major streaming platforms worldwide, with special vinyl and CD editions for collectors. Pre-orders begin January 20, 2024.

    The success of "More Love, Less Ego 2" could further cement Wizkid's position as one of Africa's most successful musical exports, following in the footsteps of his groundbreaking collaborations with Drake and Beyoncé.`,
    category: 'entertainment',
    author: 'funke-adeyemi',
    location: 'Lagos',
    image: 'images/entertainment-placeholder.svg',
    publishedAt: '2024-01-14T16:30:00Z',
    updatedAt: '2024-01-14T16:30:00Z',
    featured: false,
    breaking: false,
    tags: ['wizkid', 'afrobeats', 'album', 'music', 'entertainment'],
    readTime: 3,
    views: 9876,
    shares: 567
  },
  {
    id: 'lagos-tech-hub-expansion',
    title: "Lagos State Launches ₦50 Billion Tech Hub to Rival Silicon Valley",
    slug: "lagos-tech-hub-50-billion-silicon-valley",
    excerpt: "Lagos State Government unveils plans for a massive technology hub in Lekki, aimed at positioning Nigeria as Africa's leading tech destination and creating 100,000 jobs.",
    content: `Lagos State Government has announced the launch of the Lagos Technology City, a ₦50 billion project designed to establish the state as Africa's premier technology destination and compete with global tech hubs like Silicon Valley and Shenzhen.

    Governor Babajide Sanwo-Olu unveiled the ambitious project at the Lekki Free Trade Zone, where the 2,000-hectare tech city will be located. The development will house offices for technology companies, research institutions, startup incubators, and residential facilities for tech workers.

    "Lagos Technology City represents our vision for a digital-first economy," Governor Sanwo-Olu declared. "We are creating an ecosystem where innovation thrives, startups scale globally, and Nigeria's best minds can compete with the world."

    The project, developed in partnership with international investors including Singapore's Ascendas-Singbridge and local firms, will be completed in three phases over eight years. Phase One, scheduled for completion by 2026, will accommodate 50,000 workers and 500 companies.

    Major technology companies have already expressed interest in establishing operations at the hub. Microsoft, Google, and Meta have signed preliminary agreements, while Nigerian unicorns like Flutterwave, Paystack, and Andela are expected to relocate their headquarters to the facility.

    The development will feature state-of-the-art infrastructure including 5G connectivity, renewable energy systems, smart building technologies, and world-class security systems. A dedicated university campus will offer specialized programs in artificial intelligence, blockchain, and cybersecurity.

    Dr. Isa Pantami, Minister of Communications and Digital Economy, praised the initiative as "transformational for Nigeria's digital agenda." He confirmed federal government support through tax incentives and regulatory facilitation for companies operating within the hub.

    The Lagos Technology City is expected to create 100,000 direct jobs and 300,000 indirect jobs, significantly boosting the state's economy. Conservative estimates suggest it could contribute ₦2 trillion annually to Nigeria's GDP by 2030.

    Funding for the project comes from a combination of state government allocation (₦15 billion), private sector investment (₦25 billion), and international development finance (₦10 billion). Construction is set to begin in June 2024.

    Industry analysts view the project as a game-changer for African technology, potentially attracting billions in venture capital investment and positioning Nigeria as a serious competitor in the global tech landscape.`,
    category: 'technology',
    author: 'ibrahim-musa',
    location: 'Lagos',
    image: 'images/technology-placeholder.svg',
    publishedAt: '2024-01-14T14:20:00Z',
    updatedAt: '2024-01-14T14:20:00Z',
    featured: false,
    breaking: false,
    tags: ['lagos', 'technology', 'tech-hub', 'silicon-valley', 'innovation'],
    readTime: 4,
    views: 7234,
    shares: 298
  },
  {
    id: 'fuel-subsidy-removal-one-year',
    title: "One Year After Fuel Subsidy Removal: Mixed Results as Prices Stabilize at ₦617/Litre",
    slug: "fuel-subsidy-removal-one-year-review-prices-stabilize",
    excerpt: "A year after President Tinubu removed fuel subsidies, pump prices have stabilized around ₦617 per litre, with government savings redirected to infrastructure and social programs.",
    content: `It has been exactly one year since President Bola Tinubu announced the removal of fuel subsidies in his inaugural address, fundamentally transforming Nigeria's petroleum sector and economy. As the country marks this milestone, the results present a complex picture of challenges overcome and ongoing adjustments.

    Fuel prices, which initially spiked to over ₦800 per litre in some regions, have now stabilized around ₦617 per litre across most of the country. The Nigerian National Petroleum Corporation (NNPC) credits this stabilization to improved refining capacity and more efficient distribution networks.

    The federal government reports savings of approximately ₦8 trillion from subsidy removal, funds that have been redirected toward critical infrastructure projects and social intervention programs. These include the Presidential Compressed Natural Gas (CNG) Initiative and the expansion of mass transit systems in major cities.

    Minister of Petroleum Resources, Heineken Lokpobiri, defended the policy during a recent briefing: "The removal of subsidies has eliminated the artificial scarcity that plagued our fuel supply for decades. We now have a more sustainable and market-driven petroleum sector."

    However, the policy's impact on ordinary Nigerians remains contentious. Transportation costs increased by an average of 40%, affecting the prices of goods and services across the economy. The Nigeria Labour Congress (NLC) continues to push for additional palliatives to cushion the effects on workers.

    To address these concerns, the government has implemented several measures including the distribution of CNG conversion kits, provision of mass transit buses, and direct cash transfers to vulnerable households. Over 2 million Nigerians have benefited from these intervention programs.

    The private sector has shown mixed reactions. While oil marketers praise the end of subsidy-related debt and payment delays, small businesses report increased operational costs. Manufacturing companies like Dangote Industries have invested heavily in alternative energy sources to maintain competitiveness.

    Economic analysts note positive trends including increased government revenue, reduced corruption in the petroleum sector, and improved investment in renewable energy. However, they emphasize the need for continued monitoring of inflation and its impact on purchasing power.

    Looking ahead, the government has announced plans to achieve energy self-sufficiency through increased domestic refining capacity, with the Dangote Refinery expected to significantly boost local production when fully operational.`,
    category: 'politics',
    author: 'adewale-johnson',
    location: 'Abuja',
    image: 'images/politics-placeholder.svg',
    publishedAt: '2024-01-13T11:45:00Z',
    updatedAt: '2024-01-13T11:45:00Z',
    featured: false,
    breaking: false,
    tags: ['fuel-subsidy', 'tinubu', 'petroleum', 'economy', 'nnpc'],
    readTime: 4,
    views: 11234,
    shares: 387
  },
  {
    id: 'dangote-refinery-production-milestone',
    title: "Dangote Refinery Hits 300,000 Barrels Daily Production, Targets Full Capacity by June",
    slug: "dangote-refinery-300000-barrels-daily-production-june-target",
    excerpt: "Africa's largest oil refinery, the Dangote Petroleum Refinery, has achieved a production milestone of 300,000 barrels per day, with plans to reach full 650,000 bpd capacity by mid-2024.",
    content: `The Dangote Petroleum Refinery has reached a significant production milestone, achieving 300,000 barrels per day (bpd) output, marking a crucial step toward transforming Nigeria's petroleum landscape and reducing dependence on imported refined products.

    Aliko Dangote, Chairman of Dangote Industries Limited, announced the achievement during a facility tour with President Bola Tinubu and key government officials. The refinery, which began operations in January 2024, is progressively ramping up production toward its full capacity of 650,000 bpd.

    "This milestone represents more than just numbers; it's about Nigeria's energy independence and economic transformation," Dangote stated. "We are on track to meet our target of full production capacity by June 2024, which will make us the largest refinery in Africa and among the top 10 globally."

    The $19 billion facility, located in the Lekki Free Trade Zone, Lagos, has already begun supplying petroleum products to the domestic market, significantly reducing Nigeria's reliance on imports. Current production includes gasoline, diesel, kerosene, and aviation fuel, all meeting international quality standards.

    President Tinubu praised the project as "a testament to Nigerian ingenuity and private sector excellence." He announced government support for the refinery through favorable tax policies and guaranteed crude oil supply agreements to ensure consistent production levels.

    The refinery's impact on Nigeria's economy is already being felt. The facility has created over 30,000 direct jobs and 200,000 indirect jobs, while significantly reducing the country's foreign exchange expenditure on petroleum product imports, which previously cost Nigeria over $25 billion annually.

    NNPC Limited has signed a long-term crude supply agreement with the refinery, ensuring consistent feedstock availability. The agreement covers 300,000 barrels per day of crude oil supply, with provisions for scaling up as production increases.

    Industry experts predict that the refinery's full operation will transform Nigeria from a net importer to a potential exporter of refined petroleum products, with surplus production earmarked for regional markets including Ghana, Togo, and Cameroon.

    The facility also includes a petrochemicals complex and fertilizer plant, positioning it as an integrated industrial hub. The petrochemicals unit is expected to produce polypropylene and polyethylene, reducing Nigeria's dependence on imported plastics and chemicals.

    Environmental considerations have been central to the refinery's design, with advanced emission control systems and waste management facilities that exceed international standards. The facility aims to achieve carbon neutrality by 2030 through renewable energy integration and carbon capture technologies.`,
    category: 'business',
    author: 'chioma-okafor',
    location: 'Lagos',
    image: 'images/business-placeholder.svg',
    publishedAt: '2024-01-13T09:15:00Z',
    updatedAt: '2024-01-13T09:15:00Z',
    featured: false,
    breaking: false,
    tags: ['dangote', 'refinery', 'petroleum', 'production', 'energy'],
    readTime: 3,
    views: 8765,
    shares: 432
  },
  {
    id: 'nollywood-streaming-boom',
    title: "Nollywood Streaming Revenue Hits $500M as Netflix Expands Local Content Investment",
    slug: "nollywood-streaming-revenue-500m-netflix-investment",
    excerpt: "Nigeria's film industry achieves record streaming revenues of $500 million in 2023, driven by increased local content production and global streaming platform investments.",
    content: `Nigeria's Nollywood film industry has reached a significant milestone, generating $500 million in streaming revenues in 2023, representing a 65% increase from the previous year and establishing the country as Africa's entertainment powerhouse.

    The surge in revenue is primarily attributed to increased investment from global streaming platforms, with Netflix leading the charge by committing $100 million to Nigerian content over the next three years. Amazon Prime Video, Disney+, and Showmax have also significantly expanded their Nollywood content libraries.

    Ben Amadasun, CEO of the National Film and Video Censors Board (NFVCB), attributed the growth to improved production quality and global appeal of Nigerian stories. "Nollywood has evolved from low-budget productions to world-class films that compete favorably with international content," he said.

    Netflix's most successful Nigerian original series, "Blood Sisters" and "King of Boys: The Return of the King," have been viewed by over 50 million subscribers globally, demonstrating the international appetite for Nigerian content. The platform reports that Nigerian content accounts for 30% of its African viewership.

    The streaming boom has transformed the industry's economics, with top Nollywood producers like Kemi Adetiba, Kunle Afolayan, and Mo Abudu commanding multi-million dollar production budgets. EbonyLife Studios alone secured $25 million in streaming deals in 2023.

    Actress and producer Funke Akindele emphasized the significance of this growth: "Streaming platforms have given us the resources and global reach we've always dreamed of. Nigerian stories are now being told with the production values they deserve."

    The industry's growth has created thousands of jobs across various sectors including cinematography, sound engineering, costume design, and digital marketing. The Lagos State Film Academy reports a 40% increase in enrollment as more young Nigerians pursue careers in entertainment.

    International recognition has also followed commercial success. Nigerian films received nominations at the Toronto International Film Festival, Cannes, and the Academy Awards, with "Lionheart" becoming Nigeria's first Oscar submission.

    However, challenges remain, including piracy, inadequate infrastructure, and limited access to international distribution networks for smaller producers. The government has announced plans to establish film villages in Lagos and Abuja to address infrastructure needs.

    Industry projections suggest that Nollywood streaming revenues could reach $1 billion by 2025, driven by continued platform investment, improved internet penetration across Africa, and growing global recognition of African storytelling.

    The success has also attracted investment from other sectors, with telecoms companies, banks, and technology firms establishing content production subsidiaries to capitalize on the booming entertainment economy.`,
    category: 'entertainment',
    author: 'funke-adeyemi',
    location: 'Lagos',
    image: 'images/entertainment-placeholder.svg',
    publishedAt: '2024-01-12T18:30:00Z',
    updatedAt: '2024-01-12T18:30:00Z',
    featured: false,
    breaking: false,
    tags: ['nollywood', 'streaming', 'netflix', 'entertainment', 'revenue'],
    readTime: 4,
    views: 6543,
    shares: 234
  }
];

export const breakingNews = {
  id: 'breaking-currency-policy',
  title: "CBN Introduces New Currency Swap Policy to Boost Naira",
  url: '#naira-strengthens-against-dollar'
};

export const navigationItems = [
  { id: 'all', name: 'Home', href: '#', active: true },
  { id: 'politics', name: 'Politics', href: '#politics' },
  { id: 'business', name: 'Business', href: '#business' },
  { id: 'sports', name: 'Sports', href: '#sports' },
  { id: 'entertainment', name: 'Entertainment', href: '#entertainment' },
  { id: 'technology', name: 'Technology', href: '#technology' },
  { id: 'health', name: 'Health', href: '#health' },
  { id: 'education', name: 'Education', href: '#education' }
];

export const footerLinks = {
  categories: [
    { name: 'Politics', href: '#politics' },
    { name: 'Business', href: '#business' },
    { name: 'Sports', href: '#sports' },
    { name: 'Entertainment', href: '#entertainment' },
    { name: 'Technology', href: '#technology' },
    { name: 'Health', href: '#health' }
  ],
  about: [
    { name: 'About Us', href: '#about' },
    { name: 'Contact', href: '#contact' },
    { name: 'Careers', href: '#careers' },
    { name: 'Advertise', href: '#advertise' },
    { name: 'Privacy Policy', href: '#privacy' },
    { name: 'Terms of Service', href: '#terms' }
  ],
  contact: {
    email: 'info@nigeriadaily.com',
    phone: '+234 (0) 1 234 5678',
    address: '123 Marina, Lagos Island, Lagos, Nigeria'
  }
};