export type CityGuide = {
  slug: string;
  title: string;
  description: string;
  heading: string;
  intro: string;
  sections: { title: string; paragraphs: string[]; bullets?: string[] }[];
  faqs: { question: string; answer: string }[];
  related: { href: string; label: string }[];
};

export const CITY_GUIDES: Record<string, CityGuide> = {
  huntsville: {
    slug: 'huntsville',
    title: 'Daycare in Huntsville, AL',
    description:
      'Find daycare in Huntsville, AL with a local parent guide for Research Park, Redstone, Five Points, and South Huntsville, plus approved listings only.',
    heading: 'Daycare in Huntsville, AL',
    intro:
      'Huntsville families often search around work sites, school zones, and commute corridors rather than a single downtown radius. This page is the Huntsville daycare guide: local questions to ask, Alabama DHR licensing context, and approved directory listings for Huntsville only.',
    sections: [
      {
        title: 'Search by commute, not just by ZIP code',
        paragraphs: [
          'A workable Huntsville daycare is often the one that fits the drive between home, work, and school pickup. Families commonly compare options near Research Park, Redstone Arsenal gates, Five Points, South Huntsville, Jones Valley, and Providence because those areas create different morning and evening traffic patterns.',
          'If one parent works on Redstone and the other works in Research Park or downtown, ask programs about earliest drop-off, latest pickup, and whether late pickup fees apply. This directory does not invent hours. Hours appear only when a provider has supplied them.',
        ],
        bullets: [
          'Research Park and Cummings Research Park: look at programs that can handle a reverse commute from south or west Huntsville.',
          'Redstone Arsenal: confirm gate timing, visitor rules for tours, and whether the program can reach a backup contact quickly.',
          'Five Points, Jones Valley, and nearby intown neighborhoods: ask about parking, stroller access, and whether infant rooms have a waitlist process.',
          'South Huntsville and Providence: compare drive time on Bailey Cove, Memorial Parkway, and I-565 before you tour.',
        ],
      },
      {
        title: 'Alabama DHR licensing questions for Huntsville programs',
        paragraphs: [
          'Alabama child care licensing is handled by the Alabama Department of Human Resources (DHR). A Huntsville listing on this site is not treated as licensed unless a license number has been provided, and verification is labeled separately. Always confirm current license status with the provider and with DHR.',
          'Ask whether the program is a licensed child care center, a licensed family day care home, or a licensed group day care home. Those categories have different capacity and inspection rules. Use official DHR child care resources for the current lookup process rather than relying on a directory badge.',
        ],
      },
      {
        title: 'A practical Huntsville parent checklist',
        paragraphs: [
          'Tour more than one program when you can. Ask the same questions at each visit so you can compare answers instead of marketing language.',
        ],
        bullets: [
          'What ages are currently enrolled in the room your child would join?',
          'What are the staff-to-child ratios for that age, and who covers breaks?',
          'How are sleep, feeding, outdoor time, and illness handled?',
          'What is the tuition schedule, including registration, supply, and late-pickup fees? Confirm prices with the provider. This site does not publish guessed rates.',
          'Does the program accept Alabama DHR subsidy, and is that acceptance current?',
          'How will you be contacted if pickup will be late because of Redstone, hospital, or shift-work delays?',
        ],
      },
    ],
    faqs: [
      {
        question: 'Where should I start if I need daycare in Huntsville, AL?',
        answer:
          'Start with this Huntsville page and the live directory filter for Huntsville. Then confirm licensing with Alabama DHR, tour programs that fit your commute, and treat any unconfirmed availability as unknown.',
      },
      {
        question: 'Does this page rank the best Huntsville daycares?',
        answer:
          'No. Rocket City Care Finder does not publish rankings, star ratings, or invented reviews. Approved listings appear only after review, and missing details stay labeled as unconfirmed.',
      },
      {
        question: 'How do I check whether a Huntsville daycare is licensed?',
        answer:
          'Ask the provider for the current license number and confirm it with Alabama DHR. This directory shows a license number only when it has been provided.',
      },
    ],
    related: [
      { href: '/infant-childcare', label: 'Infant daycare in Huntsville' },
      { href: '/affordable-daycare-huntsville', label: 'Affordable daycare in Huntsville' },
      { href: '/evening-weekend-childcare', label: 'Evening and weekend childcare' },
      { href: '/part-time-childcare', label: 'Part-time daycare in Huntsville' },
      { href: '/childcare-subsidy-information', label: 'Subsidy-accepting childcare' },
      { href: '/directory/madison', label: 'Daycare in Madison, AL' },
    ],
  },
  madison: {
    slug: 'madison',
    title: 'Daycare in Madison, Alabama',
    description:
      'Find daycare in Madison, AL with local notes on Highway 72, County Line Road, Hughes Road, Town Madison, Madison City Schools, and approved listings.',
    heading: 'Daycare in Madison, AL',
    intro:
      'Madison searches are different from Huntsville searches. Families often compare programs along Highway 72, County Line Road, Hughes Road, and Town Madison, then check how pickup lines up with Madison City Schools calendars. This page is the Madison daycare guide plus approved Madison listings.',
    sections: [
      {
        title: 'Madison corridors that change the daycare search',
        paragraphs: [
          'Madison sits west of Huntsville, so a program that looks close on a map can still be a hard drive at drop-off. Compare the actual route you will use, including school traffic.',
        ],
        bullets: [
          'Highway 72 / University Drive: useful if you commute toward Huntsville or Research Park, but peak traffic can stretch pickup.',
          'County Line Road: a common north-south route between Madison neighborhoods and Huntsville jobs. Ask about earliest drop-off.',
          'Hughes Road: families near west Madison often compare programs that avoid a full cross-city drive.',
          'Town Madison: newer retail and housing growth can change parking and after-school traffic. Visit at the hour you would actually arrive.',
        ],
      },
      {
        title: 'Madison City Schools, pre-K, and kindergarten timing',
        paragraphs: [
          'Many Madison families are planning both daycare and the move into preschool or kindergarten. Madison City Schools publishes enrollment and calendar information separately from this directory. Ask programs how they handle the transition year, including half-day preschool versus full-day care.',
          'Alabama First Class Pre-K is a separate statewide program. If you are considering it, confirm current classroom locations and eligibility with official Alabama sources. This site does not invent Pre-K openings.',
        ],
      },
      {
        title: 'Alabama DHR licensing and a Madison parent checklist',
        paragraphs: [
          'Madison programs follow the same Alabama DHR child care rules as the rest of the state. Confirm the license type, ask for the license number, and look it up through official DHR resources.',
        ],
        bullets: [
          'Is the program a center, family day care home, or group day care home?',
          'What ages are accepted, and is infant care actually offered or only advertised?',
          'How does the daily schedule line up with Madison City Schools drop-off if you also have an older child?',
          'Are part-time, sibling, or subsidy arrangements available? Confirm directly with the provider.',
          'What happens on Madison City Schools closure days and teacher workdays?',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is daycare in Madison, AL the same search as Huntsville?',
        answer:
          'No. Madison has its own commute corridors, city school calendar, and neighborhood patterns. Use this Madison page for local context, then compare Huntsville listings separately if your drive crosses city lines.',
      },
      {
        question: 'Where can I find preschool in Madison, AL?',
        answer:
          'Use the Madison preschool guide for First Class Pre-K context, kindergarten-readiness questions, and approved Madison listings that include preschool ages.',
      },
      {
        question: 'Does Rocket City Care Finder list every Madison daycare?',
        answer:
          'No. Only approved listings appear. An empty result means no approved Madison listing currently matches, not that no programs exist in the city.',
      },
    ],
    related: [
      { href: '/home-daycare-madison-al', label: 'Home daycare in Madison, AL' },
      { href: '/preschool-madison-al', label: 'Preschool in Madison, AL' },
      { href: '/directory/huntsville', label: 'Daycare in Huntsville, AL' },
      { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
      { href: '/childcare-subsidy-information', label: 'Subsidy information' },
      { href: '/part-time-childcare', label: 'Part-time childcare' },
    ],
  },
  harvest: {
    slug: 'harvest',
    title: 'Childcare in Harvest, Alabama',
    description:
      'Browse approved childcare in Harvest, Alabama, with local notes for north Madison County families comparing Huntsville and Madison commutes.',
    heading: 'Childcare in Harvest, Alabama',
    intro:
      'Harvest is an unincorporated north Madison County community. Families here often compare a nearby home program with a center closer to Huntsville or Madison jobs. This page lists approved Harvest listings and the questions that matter on that commute.',
    sections: [
      {
        title: 'Harvest commute and care planning',
        paragraphs: [
          'Harvest households commonly drive toward Huntsville, Madison, or both. Ask programs about earliest drop-off and whether they can cover Madison County school calendars if you also have an older child.',
          'Because Harvest is unincorporated, city-limit assumptions can be misleading. Confirm the program address, pickup rules, and backup contacts rather than relying on a neighborhood nickname.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should Harvest families also search Huntsville or Madison?',
        answer:
          'Often yes. Many Harvest commutes end in Huntsville or Madison. Use this page for approved Harvest listings, then compare the Huntsville and Madison guides if the drive is part of your day.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/madison', label: 'Madison daycare' },
      { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
    ],
  },
  meridianville: {
    slug: 'meridianville',
    title: 'Childcare in Meridianville, AL',
    description:
      'Find approved childcare in Meridianville, Alabama, with north Madison County commute notes for families driving toward Huntsville or I-65 each day.',
    heading: 'Childcare in Meridianville, Alabama',
    intro:
      'Meridianville sits in north Madison County along routes that feed Huntsville and the Tennessee line. This page keeps Meridianville listings separate so families can compare local options before widening the search.',
    sections: [
      {
        title: 'What Meridianville families usually need to confirm',
        paragraphs: [
          'Ask whether the program can handle a Huntsville work schedule, including early drop-off. Confirm holiday closures and backup care, especially for home programs.',
          'If you also search Huntsville, compare drive time at the hour you would actually leave home. A shorter map distance is not always a shorter school-and-work trip.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Are Meridianville listings mixed into the Huntsville page?',
        answer:
          'No. This directory keeps city pages separate. A Meridianville listing appears on the Meridianville page when it is approved and connected to that city.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/hazel-green', label: 'Hazel Green childcare' },
      { href: '/part-time-childcare', label: 'Part-time childcare' },
    ],
  },
  toney: {
    slug: 'toney',
    title: 'Childcare in Toney, Alabama',
    description:
      'Browse approved childcare in Toney, Alabama, with practical notes for northwest Madison County families comparing home and center care options.',
    heading: 'Childcare in Toney, Alabama',
    intro:
      'Toney families often weigh a smaller home program against a longer drive into Huntsville or Madison. This page lists approved Toney programs and the licensing questions that matter in a more rural part of Madison County.',
    sections: [
      {
        title: 'Toney care questions worth asking',
        paragraphs: [
          'Confirm the license type with Alabama DHR, especially for home programs. Ask how the provider handles illness, holidays, and backup care if the home must close for a day.',
          'If your workday starts in Huntsville, ask about earliest drop-off and whether the program can keep a consistent pickup window.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is home daycare common for Toney families to consider?',
        answer:
          'Many families compare home and center options. Use the licensed home daycare guide for Alabama DHR family-home questions, then confirm details with each provider.',
      },
    ],
    related: [
      { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
      { href: '/directory/harvest', label: 'Harvest childcare' },
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
    ],
  },
  'new-market': {
    slug: 'new-market',
    title: 'Childcare in New Market, AL',
    description:
      'Find approved childcare in New Market, Alabama, with notes for northeast Madison County families planning care around a Huntsville work commute.',
    heading: 'Childcare in New Market, Alabama',
    intro:
      'New Market is in northeast Madison County. Families here often need a program that can cover a longer drive into Huntsville. This page lists approved New Market listings and the schedule questions that come with that commute.',
    sections: [
      {
        title: 'Planning care from New Market',
        paragraphs: [
          'Ask programs about earliest drop-off, latest pickup, and weather closures. A longer rural drive makes backup care more important.',
          'If no approved New Market listing matches your filters, widen the search to nearby Madison County cities rather than treating an empty page as a complete market survey.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What if New Market has no approved listings yet?',
        answer:
          'The page stays empty until a real program is reviewed and approved. You can still use the Huntsville guide and the full directory while the local list is filling in.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/meridianville', label: 'Meridianville childcare' },
      { href: '/evening-weekend-childcare', label: 'Evening and weekend care' },
    ],
  },
  'owens-cross-roads': {
    slug: 'owens-cross-roads',
    title: 'Childcare in Owens Cross Roads',
    description:
      'Browse approved childcare in Owens Cross Roads, Alabama, with south Madison County notes for families near Hampton Cove and south Huntsville.',
    heading: 'Childcare in Owens Cross Roads, Alabama',
    intro:
      'Owens Cross Roads families often compare local care with programs toward Hampton Cove, south Huntsville, and Guntersville Road corridors. This page lists approved Owens Cross Roads listings only.',
    sections: [
      {
        title: 'South Madison County pickup planning',
        paragraphs: [
          'Ask how the program handles afternoon traffic if you also pick up a school-age child in Huntsville or Madison County schools. Confirm whether after-school care is actually offered.',
          'If you work on Redstone or in south Huntsville, compare the real drive at drop-off and pickup rather than the midday map time.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should I also look at Huntsville listings from Owens Cross Roads?',
        answer:
          'Many families do, especially if work or school is in Huntsville. Keep this page for local approved listings, then use the Huntsville guide for commute-specific questions.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/gurley', label: 'Gurley childcare' },
      { href: '/part-time-childcare', label: 'Part-time childcare' },
    ],
  },
  triana: {
    slug: 'triana',
    title: 'Childcare in Triana, Alabama',
    description:
      'Find approved childcare in Triana, Alabama, with notes for families near Redstone Arsenal and southwest Madison County work commutes nearby.',
    heading: 'Childcare in Triana, Alabama',
    intro:
      'Triana sits in southwest Madison County near the Tennessee River and Redstone Arsenal. Families here often need care that can handle base or Huntsville work hours. This page lists approved Triana programs only.',
    sections: [
      {
        title: 'Triana and Redstone schedule questions',
        paragraphs: [
          'If a parent works on or near Redstone Arsenal, ask about earliest drop-off, late pickup rules, and who may collect the child. Confirm visitor rules before you tour.',
          'Because Triana is a small city, an empty approved-listing page is possible. Use nearby Huntsville results as a comparison, not as a substitute for confirming a real opening.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is Triana childcare the same search as Huntsville?',
        answer:
          'No. Triana has its own city page. Some families still compare Huntsville programs because of Redstone or Huntsville jobs, but listings stay tied to the city on the approved record.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/evening-weekend-childcare', label: 'Evening and weekend care' },
      { href: '/infant-childcare', label: 'Infant childcare' },
    ],
  },
  'hazel-green': {
    slug: 'hazel-green',
    title: 'Childcare in Hazel Green, AL',
    description:
      'Browse approved childcare in Hazel Green, Alabama, with north Madison County notes for families near the Tennessee line and Huntsville jobs.',
    heading: 'Childcare in Hazel Green, Alabama',
    intro:
      'Hazel Green is in north Madison County near the Tennessee line. Families may work in Huntsville, commute north, or both. This page lists approved Hazel Green listings and the questions that come with a border-area search.',
    sections: [
      {
        title: 'Hazel Green search notes',
        paragraphs: [
          'Confirm the program address and Alabama license details. If you also consider care across the state line, remember that Tennessee licensing is a separate system and is outside this directory.',
          'Ask about holiday calendars and weather closures. North county drives can be longer than they look on a map.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does this directory include Tennessee childcare listings?',
        answer:
          'No. Rocket City Care Finder covers North Alabama cities in this project, including Hazel Green. It does not publish Tennessee programs.',
      },
    ],
    related: [
      { href: '/directory/meridianville', label: 'Meridianville childcare' },
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
    ],
  },
  gurley: {
    slug: 'gurley',
    title: 'Childcare in Gurley, Alabama',
    description:
      'Find approved childcare in Gurley, Alabama, with east Madison County notes for families commuting toward Huntsville jobs or Jackson County towns.',
    heading: 'Childcare in Gurley, Alabama',
    intro:
      'Gurley is in east Madison County. Families often compare a local program with a Huntsville commute. This page lists approved Gurley listings and keeps that smaller-city search distinct.',
    sections: [
      {
        title: 'Gurley care planning',
        paragraphs: [
          'Ask about earliest drop-off if you work in Huntsville, and confirm backup care if a home program must close. Smaller communities can have fewer approved listings at launch.',
          'Use Alabama DHR resources to confirm any license number the provider gives you.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What should I do if Gurley has no matching approved listings?',
        answer:
          'Keep the empty state honest. You can browse nearby Huntsville or Owens Cross Roads pages and the full directory while more local programs are reviewed.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/owens-cross-roads', label: 'Owens Cross Roads childcare' },
      { href: '/directory/scottsboro', label: 'Scottsboro childcare' },
    ],
  },
  athens: {
    slug: 'athens',
    title: 'Childcare in Athens, Alabama',
    description:
      'Browse approved childcare in Athens, Alabama, with Limestone County notes for families commuting toward Huntsville jobs or the I-65 corridor.',
    heading: 'Childcare in Athens, Alabama',
    intro:
      'Athens is the Limestone County seat, west of Huntsville. Families often compare Athens programs with a Huntsville or Madison work commute along US-72. This page lists approved Athens listings only.',
    sections: [
      {
        title: 'Athens and Limestone County search notes',
        paragraphs: [
          'Confirm whether a program follows Athens City Schools or Limestone County Schools calendars if you also have a school-age child. Ask about teacher workdays and holiday coverage.',
          'If you work in Huntsville, compare US-72 traffic at drop-off and pickup. A program that is easy at noon may be difficult at 7:30 a.m.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Are Athens listings included on the Huntsville page?',
        answer:
          'No. Athens has its own city page. Use the directory filter if you want to search more than one city at a time.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/madison', label: 'Madison daycare' },
      { href: '/childcare-subsidy-information', label: 'Subsidy information' },
    ],
  },
  decatur: {
    slug: 'decatur',
    title: 'Childcare in Decatur, Alabama',
    description:
      'Find approved childcare in Decatur, Alabama, with Morgan County notes for families comparing local care and a longer Huntsville work commute.',
    heading: 'Childcare in Decatur, Alabama',
    intro:
      'Decatur is in Morgan County, southwest of Huntsville. This page is for families who need Decatur care or who are comparing a Decatur program with a longer northbound commute. Only approved Decatur listings appear here.',
    sections: [
      {
        title: 'Decatur search notes',
        paragraphs: [
          'Ask programs about shift schedules if you work in manufacturing, healthcare, or another nonstandard-hour job. Evening or weekend care appears only when it has been confirmed.',
          'If you also search Huntsville, treat that as a separate commute decision. Do not assume a Decatur listing can cover a Huntsville pickup.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does Rocket City Care Finder rank Decatur daycares?',
        answer:
          'No. The directory does not publish rankings or invented reviews. Approved listings appear with confirmed fields only.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/evening-weekend-childcare', label: 'Evening and weekend care' },
      { href: '/directory/athens', label: 'Athens childcare' },
    ],
  },
  scottsboro: {
    slug: 'scottsboro',
    title: 'Childcare in Scottsboro, AL',
    description:
      'Browse approved childcare in Scottsboro, Alabama, with Jackson County notes for families who need local care or a Huntsville work commute north.',
    heading: 'Childcare in Scottsboro, Alabama',
    intro:
      'Scottsboro is the Jackson County seat, east of Huntsville. Families may need care in town or a program that can support a longer Huntsville workday. This page lists approved Scottsboro listings only.',
    sections: [
      {
        title: 'Scottsboro and Jackson County questions',
        paragraphs: [
          'Ask about earliest drop-off and latest pickup if a parent commutes toward Huntsville. Confirm weather and holiday closures.',
          'If you need help paying for care, use the Alabama subsidy overview and confirm current provider participation directly. This site marks subsidy acceptance only after confirmation.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is Scottsboro included in the Huntsville daycare page?',
        answer:
          'No. Scottsboro has its own city page so Jackson County families can search locally without mixing Huntsville results.',
      },
    ],
    related: [
      { href: '/directory/huntsville', label: 'Huntsville daycare' },
      { href: '/directory/gurley', label: 'Gurley childcare' },
      { href: '/childcare-subsidy-information', label: 'Subsidy information' },
    ],
  },
  cullman: {
    slug: 'cullman',
    title: 'Childcare in Cullman, Alabama',
    description:
      'Find approved childcare in Cullman, Alabama, with local notes for families comparing in-town care and a longer I-65 commute toward Huntsville.',
    heading: 'Childcare in Cullman, Alabama',
    intro:
      'Cullman is south of the Huntsville metro along I-65. This page is for families who need Cullman care, not a Huntsville substitute. Only approved Cullman listings appear here.',
    sections: [
      {
        title: 'Cullman search notes',
        paragraphs: [
          'Ask programs about local school calendars, holiday coverage, and whether part-time schedules are actually available. Confirm tuition with the provider.',
          'If a parent commutes north on I-65, compare drop-off timing carefully. This directory does not estimate drive times or openings.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why does Cullman have its own page?',
        answer:
          'Cullman is part of the North Alabama city set for this directory. Keeping a separate page avoids mixing Cullman results into Huntsville or Madison searches.',
      },
    ],
    related: [
      { href: '/directory', label: 'Full childcare directory' },
      { href: '/part-time-childcare', label: 'Part-time childcare' },
      { href: '/childcare-subsidy-information', label: 'Subsidy information' },
    ],
  },
};

export function getCityGuide(slug: string): CityGuide | undefined {
  return CITY_GUIDES[slug];
}
