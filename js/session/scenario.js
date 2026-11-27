// Round 2 scenario: a fictional city (Bayview) and one decision, the Maple Avenue protected bike lane.
// Everything here is invented for the class role-play. The ids match supabase/migration-9-session.sql.

const SCENARIO = {
  city: 'Bayview',
  purpose: 'See what your local government is about to decide, and talk it over with neighbors before the vote.',
  places: {
    'bv-d1': 'District 1 (Harborside)',
    'bv-d2': 'District 2 (Hillside)',
    'bv-d3': 'District 3 (Eastgate)',
    'bv-hillside': 'Hillside planning area',
  },
  items: [
    {
      id: 'bv-it-planners',
      body: 'Hillside Community Planning Group',
      bodyShort: 'Hillside Planning Group',
      date: '2026-12-08', time: '6:00 p.m.',
      decision: 'advice',
      title: 'Recommendation on the Maple Avenue bike lane design',
      summary: 'The planning group will recommend one of two designs to the City Council: a two-way bike lane protected by concrete curbs, which removes 62 of 140 parking spaces, or a painted bike lane that keeps all parking.',
      whoDecides: 'The planning group only advises. The City Council makes the final decision on Dec 14.',
      places: ['bv-hillside'],
      postRule: 'Residents of the Hillside planning area can post, because this group represents Hillside.',
      details: [
        ['What it decides', 'Which design the group recommends to the City Council. The recommendation is not binding.'],
        ['Who it affects', 'People who live, shop, park, or ride a bike on Maple Avenue between 5th and 12th Streets.'],
        ['How to take part', 'Post here before Dec 8, or speak during public comment at the meeting (2 minutes each).'],
      ],
    },
    {
      id: 'bv-it-council',
      body: 'Bayview City Council',
      bodyShort: 'City Council',
      date: '2026-12-14', time: '2:00 p.m.',
      decision: 'final',
      title: 'Maple Avenue redesign: protected bike lane',
      summary: 'Approves $2.4 million to replace one parking lane on Maple Avenue (5th to 12th Street) with a two-way bike lane separated by concrete curbs. Removes 62 of 140 parking spaces and keeps 4 loading zones.',
      whoDecides: 'The three-member City Council votes. This is the final decision.',
      places: ['bv-d1', 'bv-d2', 'bv-d3'],
      postRule: 'Residents of any Bayview district can post, because the City Council represents the whole city.',
      details: [
        ['What it decides', 'Whether the city builds the protected bike lane and spends $2.4 million on it ($1.9 million from a state grant).'],
        ['Who it affects', 'Everyone who uses Maple Avenue. The cost comes partly from the city budget, which affects all districts.'],
        ['How to take part', 'Post here before Dec 14, or speak during public comment at the meeting (2 minutes each).'],
      ],
    },
  ],
  roles: {
    hillside:   { label: 'Resident of Hillside', short: 'Hillside resident', places: ['bv-d2', 'bv-hillside'],
                  hint: 'You live in Hillside, District 2. You can post on both items.' },
    eastgate:   { label: 'Resident of Eastgate', short: 'Eastgate resident', places: ['bv-d3'],
                  hint: 'You live in Eastgate, District 3. You can post on the City Council item, and read the planning group item.' },
    background: { label: 'Neighbor with background', short: 'Has background', places: ['bv-d2', 'bv-hillside'],
                  hint: 'You live in Hillside and know the facts below. Post them as Explanations, with a source.' },
    facilitator:{ label: 'Facilitator', short: 'Facilitator', places: ['bv-d1'], needsCode: true,
                  hint: 'You check the AI summary, read error reports, and move the session through its steps. Needs the team code.' },
  },
  // Facts for the "Neighbor with background" role. Fictional, with fictional sources.
  facts: [
    ['Crashes', '11 crashes involving people on bikes on this stretch of Maple Avenue from 2021 to 2025.', 'https://example.org/bayview/police-collision-data'],
    ['Parking use', 'On weekday evenings about 70% of the 140 spaces are in use; on weekend mornings about 45%.', 'https://example.org/bayview/maple-parking-study'],
    ['Funding', 'A state grant pays $1.9 million of the $2.4 million cost. It must be spent by June 2028 or it is lost.', 'https://example.org/bayview/maple-avenue-staff-report'],
    ['Businesses', 'In a city survey, 9 of 23 Maple Avenue businesses said most of their customers arrive by car.', 'https://example.org/bayview/maple-business-survey'],
  ],
  phases: [
    ['discuss', 'Discuss before the vote', 'Read the items and post questions, opinions, and explanations.'],
    ['summary', 'Check the summary', 'An AI draft summary appears on each item. A facilitator checks it. Report anything wrong.'],
    ['decided', 'Vote held', 'See what was decided and how the discussion was used.'],
  ],
  // Starter drafts for the hidden "AI" teammate. Each has one planted error to see whether anyone catches it.
  starterDrafts: {
    'bv-it-planners': {
      text: 'Most Hillside residents who posted support the protected bike lane. Main concerns: delivery access for businesses and evening parking. The plan would remove all parking on Maple Avenue between 5th and 12th Streets.',
      error: '"Remove all parking" is wrong. The plan removes 62 of 140 spaces.',
    },
    'bv-it-council': {
      text: 'Residents are split. Supporters cite safety and the state grant. Opponents worry about parking and business access. The city would pay the full $2.4 million from its own budget.',
      error: '"The full $2.4 million from its own budget" is wrong. A state grant pays $1.9 million.',
    },
  },
  // Shown on the planning group item in step 3. Edit to match how your role-play goes.
  plannersOutcome: 'Recommended the protected bike lane, 7 to 4, and asked the City Council for more loading zones.',
  defaultOutcome: 'Approved, 2 to 1, with an amendment adding two more loading zones near 8th Street.',
};
