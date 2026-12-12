/* Civic Lens, UCSD edition: sample meetings, agenda items and discussions.
   Source: the team's meeting list (Dec 2026 and Jan 2027 college council meetings).
   Everything here is SAMPLE CONTENT for a class prototype. Show CL_SAMPLE_NOTICE on the
   Welcome screen and in the demo banner.

   Shape:
   MEETINGS[] = { id, body, college, date 'YYYY-MM-DD', time 'HH:MM' (24h, America/Los_Angeles),
                  location, items[] }
   item      = { id, title, summary, options[{k,t}], posts[], outcome? }
               Status is computed from the meeting time: before it = open, after it = closed.
               Past items carry an outcome; upcoming items don't.
   outcome   = { result, councilVote, students:{A,B,N,votes} (percentages), note? }
   post      = { id, by (key in PEOPLE, or 'anon'), type 'q'|'op'|'ex', text, src?, stars, hoursAgo,
                 replies[] }   Explanations with src get the Sourced badge.
*/

const CL_SAMPLE_NOTICE = "Sample content. The meetings, agenda items, votes, outcomes and discussions in this prototype were written by our team for a COGS 123 class project at UC San Diego. They may not match real meeting schedules, and they don't reflect real decisions or statements by any college council, the AS Senate or campus office.";

const PEOPLE = {
  maya:  { name: "Maya",  kind: "student", college: "Revelle",   year: "2nd year" },
  omar:  { name: "Omar",  kind: "student", college: "Revelle",   year: "1st year" },
  devon: { name: "Devon", kind: "student", college: "Revelle",   year: "4th year+" },
  lena:  { name: "Lena",  kind: "student", college: "Muir",      year: "3rd year" },
  sam:   { name: "Sam",   kind: "student", college: "Muir",      year: "1st year" },
  priya: { name: "Priya", kind: "student", college: "Marshall",  year: "2nd year" },
  luis:  { name: "Luis",  kind: "student", college: "Marshall",  year: "Transfer" },
  jordan:{ name: "Jordan",kind: "student", college: "Warren",    year: "3rd year" },
  kai:   { name: "Kai",   kind: "student", college: "Warren",    year: "2nd year" },
  riley: { name: "Riley", kind: "student", college: "Roosevelt", year: "1st year" },
  ana:   { name: "Ana",   kind: "student", college: "Roosevelt", year: "3rd year" },
  theo:  { name: "Theo",  kind: "student", college: "Sixth",     year: "2nd year" },
  mia:   { name: "Mia",   kind: "student", college: "Sixth",     year: "4th year+" },
  noah:  { name: "Noah",  kind: "student", college: "Seventh",   year: "1st year" },
  zoe:   { name: "Zoe",   kind: "student", college: "Seventh",   year: "3rd year" },
  jay:   { name: "Jay",   kind: "student", college: "Eighth",    year: "2nd year" },
  ella:  { name: "Ella",  kind: "student", college: "Eighth",    year: "4th year+" },
  chris: { name: "Chris", kind: "staff", department: "Student Affairs", job: "Program coordinator" }
};

const SUPPORT = [{ k: "A", t: "Support" }, { k: "B", t: "Oppose" }];

/* small helpers so the data stays readable */
let _pid = 0;
const P = (type, by, text, opts = {}) => ({ id: "p" + (++_pid), by, type, text, src: opts.src || "", stars: opts.stars || 0, hoursAgo: opts.h || 6, replies: opts.replies || [] });
const q  = (by, text, opts) => P("q", by, text, opts);
const op = (by, text, opts) => P("op", by, text, opts);
const ex = (by, text, src, opts = {}) => P("ex", by, text, { ...opts, src });
const R  = (by, text, h = 3) => ({ id: "r" + (++_pid), by, text, hoursAgo: h });

const MEETINGS = [

/* ======================= REVELLE ======================= */
{ id: "rev-1203", body: "Revelle College Council", college: "Revelle", date: "2026-12-03", time: "17:00", location: "[Location]", items: [
  { id: "rev-1203-1", title: "Extended study space hours", summary: "Proposal to extend study space operating hours during midterms and finals week to accommodate students with demanding academic schedules.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "10–1", students: { A: 84, B: 9, N: 7, votes: 96 } },
    posts: [ op("maya", "Finals week is when I need a quiet room at midnight the most. Strong yes.", { stars: 14, h: 220 }),
             q("omar", "Would extended hours need extra staff, or just keeping the doors open?", { stars: 5, h: 214, replies: [R("devon", "Staffing is usually the main cost, so the council would have to weigh that.", 210)] }) ] },
  { id: "rev-1203-2", title: "Sun God Festival funding", summary: "Consider allocating additional student activity funds toward festival entertainment, safety measures, and hydration stations.", options: SUPPORT,
    outcome: { result: "Approved with changes", councilVote: "7–4", students: { A: 52, B: 38, N: 10, votes: 88 }, note: { text: "We approved more for safety and hydration, and less for entertainment than first proposed.", by: "Council chair (sample)" } },
    posts: [ op("devon", "Safety and water first. Entertainment money matters less if people end up in medical tents.", { stars: 19, h: 218 }),
             op("omar", "I'd rather see the money go to academic support than a bigger stage.", { stars: 8, h: 212 }) ] },
  { id: "rev-1203-3", title: "Academic resource expansion", summary: "Proposal to increase funding for STEM tutoring and peer-led academic support programs.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "11–0", students: { A: 79, B: 12, N: 9, votes: 74 } },
    posts: [ op("maya", "Peer tutors helped me pass chem. More sessions in the evening would help a lot.", { stars: 11, h: 216 }),
             q("omar", "Does this include tutoring for non-STEM classes too?", { stars: 3, h: 211 }) ] }
]},
{ id: "rev-0111", body: "Revelle College Council", college: "Revelle", date: "2027-01-11", time: "17:00", location: "[Location]", items: [
  { id: "rev-0111-1", title: "Humanities writing requirement reform", summary: "Proposal to reevaluate the Humanities (HUM) course sequence, including the number of required courses, workload expectations, and availability of summer course offerings.", options: SUPPORT,
    posts: [ q("omar", "Would fewer HUM courses mean losing something important, or just less busywork?", { stars: 9, h: 20, replies: [R("devon", "The proposal is about reevaluating, not cutting. It covers workload and summer options too.", 18)] }),
             ex("devon", "Per the agenda, this looks at three things: how many HUM courses are required, the workload, and summer availability.", "https://revelle.ucsd.edu", { stars: 12, h: 16 }),
             op("maya", "Summer sections would help anyone trying to graduate early or catch up.", { stars: 7, h: 9 }) ] },
  { id: "rev-0111-2", title: "Basic Needs Center funding", summary: "Proposal to advocate for increased funding for the Basic Needs Center to expand food assistance, emergency housing support, and financial resources for students.", options: SUPPORT,
    posts: [ op("maya", "This should be a top priority. Students can't focus on class when they're hungry.", { stars: 21, h: 22 }),
             ex("devon", "This is an advocacy item: the council would ask for more funding, not pay for it directly.", "https://basicneeds.ucsd.edu", { stars: 10, h: 14 }),
             q("anon", "Is there a way to use these services without anyone knowing?", { stars: 6, h: 7, replies: [R("chris", "Good question to ask the center directly. Privacy is a common concern.", 5)] }) ] },
  { id: "rev-0111-3", title: "Extended Geisel Library hours", summary: "Proposal to extend overnight library access during midterms and finals to accommodate students with demanding academic schedules.", options: SUPPORT,
    posts: [ op("omar", "Geisel at 2 am during finals would be a dream. My dorm is too loud.", { stars: 15, h: 19 }),
             q("maya", "How does this connect with the extended study space hours approved in December?", { stars: 8, h: 12, replies: [R("devon", "That one was college study rooms. This is about Geisel specifically.", 11)] }),
             op("anon", "Only if there's security and a safe way to get home late.", { stars: 9, h: 4 }) ] },
  { id: "rev-0111-4", title: "Sun God Festival budget allocation", summary: "Review of a proposed redistribution of festival funding between artist performances, student activities, security, and accessibility accommodations.", options: SUPPORT,
    posts: [ q("omar", "What does redistribution mean here? Is the total budget changing?", { stars: 7, h: 21, replies: [R("devon", "From the agenda it's the same pot split differently across four areas.", 20)] }),
             op("devon", "More for accessibility and security is the right call, even if the headliner is smaller.", { stars: 13, h: 15 }),
             op("maya", "Student activities are what people actually remember. Keep those funded.", { stars: 6, h: 8 }) ] }
]},

/* ======================= MUIR ======================= */
{ id: "muir-1204", body: "Muir College Council", college: "Muir", date: "2026-12-04", time: "16:00", location: "[Location]", items: [
  { id: "muir-1204-1", title: "Sustainable dining initiative", summary: "Proposal to reduce single-use dining containers and expand reusable container programs across college dining facilities.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "9–2", students: { A: 71, B: 18, N: 11, votes: 81 } },
    posts: [ op("lena", "The amount of to-go trash after lunch is wild. Reusables should be the default.", { stars: 16, h: 196 }),
             q("sam", "What happens if I forget to return a container?", { stars: 6, h: 190 }) ] },
  { id: "muir-1204-2", title: "Outdoor community spaces", summary: "Consider installing additional shaded seating, outdoor study tables, and charging stations.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "11–0", students: { A: 88, B: 5, N: 7, votes: 70 } },
    posts: [ op("sam", "Charging stations outside would make studying outdoors actually possible.", { stars: 12, h: 194 }),
             op("lena", "Shade please. The sun on those tables in spring is brutal.", { stars: 9, h: 188 }) ] },
  { id: "muir-1204-3", title: "Sun God Festival waste reduction", summary: "Proposal to introduce additional recycling and composting stations and reduce plastic waste during the festival.", options: SUPPORT,
    outcome: { result: "Recommended to AS", councilVote: "10–1", students: { A: 76, B: 13, N: 11, votes: 64 } },
    posts: [ op("lena", "Compost stations only work if there are volunteers explaining what goes where.", { stars: 10, h: 192 }),
             q("sam", "Does the college council control festival rules, or can it only recommend?", { stars: 4, h: 186, replies: [R("lena", "This one was sent to AS as a recommendation.", 180)] }) ] }
]},
{ id: "muir-0112", body: "Muir College Council", college: "Muir", date: "2027-01-12", time: "17:00", location: "[Location]", items: [
  { id: "muir-0112-1", title: "Muir College Writing Program availability", summary: "Proposal to increase the number of available MCWP course sections and provide greater enrollment flexibility for students completing their writing requirements.", options: SUPPORT,
    posts: [ op("sam", "I couldn't get into MCWP my first quarter. More sections would help a lot.", { stars: 14, h: 23 }),
             ex("lena", "The proposal asks for more MCWP sections and more flexibility in when you can enroll.", "https://muir.ucsd.edu", { stars: 9, h: 17 }),
             q("sam", "Would more sections mean bigger classes, or more instructors?", { stars: 5, h: 10 }) ] },
  { id: "muir-0112-2", title: "Sustainable dining incentive program", summary: "Proposal to introduce incentives for students who use reusable dining containers and participate in campus waste reduction programs.", options: SUPPORT,
    posts: [ op("lena", "Builds on December's reusable container vote. Rewards would get more people on board.", { stars: 11, h: 21 }),
             q("sam", "What kind of incentives? Dining dollars, discounts?", { stars: 7, h: 13, replies: [R("lena", "The agenda doesn't say yet. Worth asking at the meeting.", 12)] }),
             op("anon", "Fine with this as long as it doesn't raise meal prices for everyone else.", { stars: 6, h: 6 }) ] },
  { id: "muir-0112-3", title: "Affordable campus parking", summary: "Proposal to advocate for reduced parking permit costs and discounted parking options for students who commute to campus.", options: SUPPORT,
    posts: [ op("anon", "As a commuter, permits are one of my biggest expenses after rent.", { stars: 18, h: 22 }),
             q("sam", "Would cheaper parking mean fewer spots or more traffic on campus?", { stars: 6, h: 15, replies: [R("lena", "That's the trade-off people raise most. Transit options matter too.", 14)] }),
             ex("lena", "This is advocacy: the council would ask the campus to lower permit costs, not set prices itself.", "https://transportation.ucsd.edu", { stars: 8, h: 9 }) ] },
  { id: "muir-0112-4", title: "Basic Needs Center food distribution", summary: "Consider establishing an additional food distribution location within Muir College to improve access to free groceries and essential supplies.", options: SUPPORT,
    posts: [ op("lena", "A closer location would make a big difference for people without a car.", { stars: 13, h: 20 }),
             q("sam", "Where in Muir would it go? Space is already tight.", { stars: 5, h: 11 }),
             ex("chris", "Distribution sites usually need storage, staffing and set hours. Those details will shape the plan.", "https://basicneeds.ucsd.edu", { stars: 7, h: 5 }) ] }
]},

/* ======================= MARSHALL ======================= */
{ id: "mar-1205", body: "Marshall College Council", college: "Marshall", date: "2026-12-05", time: "17:00", location: "[Location]", items: [
  { id: "mar-1205-1", title: "Affordable student dining", summary: "Proposal to establish more affordable meal options for students experiencing financial difficulties.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "10–0", students: { A: 86, B: 6, N: 8, votes: 92 } },
    posts: [ op("priya", "A few low-cost meals every day would help so many people.", { stars: 17, h: 172 }),
             q("luis", "How would they decide who qualifies?", { stars: 6, h: 166 }) ] },
  { id: "mar-1205-2", title: "Campus accessibility improvements", summary: "Review funding for accessible pathways, ramps, seating, and signage throughout college facilities.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "10–0", students: { A: 91, B: 3, N: 6, votes: 68 } },
    posts: [ op("luis", "Some paths are hard to use with a scooter or crutches. Glad this is on the list.", { stars: 12, h: 170 }),
             op("priya", "Better signage helps everyone, not just people with disabilities.", { stars: 8, h: 164 }) ] },
  { id: "mar-1205-3", title: "Triton Center resource accessibility", summary: "Consider recommending that the Triton Center prioritize accessible student services and resources for underserved student populations.", options: SUPPORT,
    outcome: { result: "Recommended", councilVote: "8–2", students: { A: 69, B: 17, N: 14, votes: 59 } },
    posts: [ q("priya", "What is the Triton Center going to include? Hard to vote without knowing.", { stars: 9, h: 168 }),
             op("luis", "Putting services in one accessible place would save transfer students a lot of running around.", { stars: 7, h: 160 }) ] }
]},
{ id: "mar-0113", body: "Marshall College Council", college: "Marshall", date: "2027-01-13", time: "18:00", location: "[Location]", items: [
  { id: "mar-0113-1", title: "Dimensions of Culture curriculum review", summary: "Proposal to review the Dimensions of Culture (DOC) writing sequence and incorporate additional contemporary topics related to social inequality, representation, and public policy.", options: SUPPORT,
    posts: [ op("priya", "DOC was one of my favorite classes. Current topics would make it even more relevant.", { stars: 10, h: 21 }),
             q("luis", "Would this change workload, or just the topics?", { stars: 6, h: 14, replies: [R("priya", "The proposal is about topics. Workload isn't mentioned.", 13)] }),
             op("anon", "Hope it stays balanced and leaves room for different viewpoints.", { stars: 8, h: 7 }) ] },
  { id: "mar-0113-2", title: "Emergency Student Assistance Fund", summary: "Proposal to allocate a portion of college funds toward emergency financial assistance for students experiencing housing insecurity, food insecurity, or unexpected expenses.", options: SUPPORT,
    posts: [ op("luis", "One surprise car repair can derail a quarter. An emergency fund is a real safety net.", { stars: 16, h: 22 }),
             q("priya", "How much of the college budget would go to this?", { stars: 7, h: 15 }),
             ex("chris", "Emergency funds usually set a per-student limit and a quick application. Those terms are worth asking about.", "https://marshall.ucsd.edu", { stars: 6, h: 8 }) ] },
  { id: "mar-0113-3", title: "Sun God Festival accessibility", summary: "Proposal to expand accessible viewing areas, quiet spaces, and accommodations for students with disabilities during Sun God Festival.", options: SUPPORT,
    posts: [ op("priya", "Quiet spaces would help a lot of people who get overwhelmed in big crowds.", { stars: 13, h: 20 }),
             op("luis", "Matches what Revelle and Roosevelt are discussing. Colleges should push this together.", { stars: 9, h: 12 }),
             q("anon", "Would accessible viewing areas need registering ahead of time?", { stars: 4, h: 5 }) ] },
  { id: "mar-0113-4", title: "Triton Center student resource expansion", summary: "Consider recommending that the Triton Center provide dedicated spaces for first-generation students, transfer students, and students from underrepresented communities.", options: SUPPORT,
    posts: [ op("luis", "Transfers often feel like guests on campus. A dedicated space would change that.", { stars: 15, h: 19 }),
             q("priya", "Is this the same Triton Center the council discussed in December?", { stars: 5, h: 13, replies: [R("luis", "Yes. December was about accessibility; this is about dedicated spaces.", 12)] }),
             op("anon", "Love it, as long as it's open to everyone too.", { stars: 6, h: 4 }) ] }
]},

/* ======================= WARREN ======================= */
{ id: "war-1207", body: "Warren College Council", college: "Warren", date: "2026-12-07", time: "18:00", location: "[Location]", items: [
  { id: "war-1207-1", title: "Campus transportation expansion", summary: "Proposal to increase shuttle frequency and extend evening transportation services for students.", options: SUPPORT,
    outcome: { result: "Recommended to AS", councilVote: "9–1", students: { A: 82, B: 8, N: 10, votes: 99 } },
    posts: [ op("jordan", "Waiting 20 minutes for a shuttle at night is not safe. More evening runs please.", { stars: 20, h: 148 }),
             q("kai", "Does the college pay for shuttles, or is this a recommendation?", { stars: 6, h: 142, replies: [R("jordan", "It went to AS as a recommendation.", 120)] }) ] },
  { id: "war-1207-2", title: "Student technology resources", summary: "Consider funding additional computer workstations, charging stations, and equipment rental services.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "8–2", students: { A: 74, B: 14, N: 12, votes: 66 } },
    posts: [ op("kai", "My laptop died week 8 last year. Rentals would have saved my quarter.", { stars: 11, h: 146 }),
             op("jordan", "Workstations are less useful now that most people have laptops. Focus on rentals.", { stars: 7, h: 140 }) ] },
  { id: "war-1207-3", title: "Electric scooter and bicycle regulations", summary: "Proposal to establish designated parking areas and additional safety guidelines for electric scooters and bicycles.", options: SUPPORT,
    outcome: { result: "Tabled", councilVote: "Moved to Jan 14", students: { A: 58, B: 31, N: 11, votes: 85 }, note: { text: "We moved this to January to get more input on enforcement.", by: "Council chair (sample)" } },
    posts: [ op("jordan", "Parking zones yes. Speed rules are hard to enforce.", { stars: 9, h: 144 }),
             op("anon", "I've almost been hit twice on Library Walk. Something has to change.", { stars: 14, h: 138 }) ] }
]},
{ id: "war-0114", body: "Warren College Council", college: "Warren", date: "2027-01-14", time: "17:00", location: "[Location]", items: [
  { id: "war-0114-1", title: "Warren Writing Program flexibility", summary: "Proposal to expand Warren Writing (WCWP) course offerings through additional sections, hybrid instruction, and alternative scheduling options.", options: SUPPORT,
    posts: [ op("kai", "Hybrid sections would really help people with jobs.", { stars: 12, h: 22 }),
             q("jordan", "Would hybrid count the same toward the requirement?", { stars: 6, h: 15, replies: [R("kai", "That should be the plan, but it's a good question for the meeting.", 14)] }),
             ex("jordan", "The proposal covers three changes: more sections, hybrid instruction, and alternative schedules.", "https://warren.ucsd.edu", { stars: 8, h: 9 }) ] },
  { id: "war-0114-2", title: "Campus parking and transportation reform", summary: "Proposal to advocate for an increase in student parking availability and improved shuttle connections between residential areas, parking structures, and academic buildings.", options: SUPPORT,
    posts: [ op("jordan", "Follows up December's shuttle vote. Connecting parking structures to classes is the missing piece.", { stars: 14, h: 21 }),
             q("kai", "More parking or better shuttles: which would the council push harder for?", { stars: 7, h: 13 }),
             op("anon", "Better shuttles would help more people than more parking.", { stars: 9, h: 6 }) ] },
  { id: "war-0114-3", title: "Student technology lending program", summary: "Consider allocating college funds toward a technology lending program that provides temporary access to laptops, calculators, chargers, and other academic equipment.", options: SUPPORT,
    posts: [ op("kai", "Graphing calculators are so expensive for one class. Lending makes sense.", { stars: 11, h: 20 }),
             q("jordan", "How long could you borrow something? A day, a week, a quarter?", { stars: 5, h: 12 }),
             ex("chris", "Lending programs usually need a checkout system and a plan for damage or loss. Worth asking how that would work.", "https://warren.ucsd.edu", { stars: 6, h: 7 }) ] },
  { id: "war-0114-4", title: "Electric scooter safety regulations", summary: "Proposal to implement designated scooter parking zones, speed restrictions in high-traffic pedestrian areas, and additional campus safety signage.", options: SUPPORT,
    posts: [ op("anon", "Back from December. Speed limits on Library Walk at class change times would be enough.", { stars: 13, h: 22 }),
             q("kai", "Who would enforce speed limits?", { stars: 8, h: 14, replies: [R("jordan", "That's why it was tabled last time. Signage and zones may be the realistic part.", 13)] }),
             op("jordan", "Parking zones would also stop scooters blocking doorways.", { stars: 7, h: 8 }) ] }
]},

/* ======================= ROOSEVELT ======================= */
{ id: "roo-1208", body: "Roosevelt College Council", college: "Roosevelt", date: "2026-12-08", time: "17:00", location: "[Location]", items: [
  { id: "roo-1208-1", title: "International student support", summary: "Proposal to expand orientation programs and academic resources for international students.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "10–0", students: { A: 85, B: 5, N: 10, votes: 72 } },
    posts: [ op("ana", "Orientation went by so fast. Follow-up sessions during the quarter would help.", { stars: 12, h: 124 }),
             q("riley", "Would this include help with visas and work rules?", { stars: 5, h: 118 }) ] },
  { id: "roo-1208-2", title: "Multicultural campus festival", summary: "Consider allocating student activity funds toward a festival featuring cultural performances, food, and student organizations.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "9–1", students: { A: 77, B: 12, N: 11, votes: 80 } },
    posts: [ op("riley", "This would be a great way to find student orgs as a first-year.", { stars: 10, h: 122 }),
             op("ana", "Make sure student orgs get paid for food, not just asked to volunteer.", { stars: 9, h: 116 }) ] },
  { id: "roo-1208-3", title: "Multilingual campus resources", summary: "Proposal to make essential campus information and student service instructions available in additional languages.", options: SUPPORT,
    outcome: { result: "Recommended", councilVote: "10–0", students: { A: 81, B: 7, N: 12, votes: 61 } },
    posts: [ op("ana", "My parents can't read most campus emails. Even key pages in more languages would help.", { stars: 14, h: 120 }),
             q("riley", "Which languages would they start with?", { stars: 4, h: 114 }) ] }
]},
{ id: "roo-0115", body: "Roosevelt College Council", college: "Roosevelt", date: "2027-01-15", time: "17:00", location: "[Location]", items: [
  { id: "roo-0115-1", title: "Making of the Modern World requirement review", summary: "Proposal to reevaluate the Making of the Modern World (MMW) course sequence, including course availability, writing workload, and flexibility for students studying abroad.", options: SUPPORT,
    posts: [ op("ana", "Studying abroad almost cost me a quarter because of MMW timing. Flexibility would help.", { stars: 13, h: 22 }),
             q("riley", "Is this about cutting MMW or just changing how it's offered?", { stars: 8, h: 15, replies: [R("ana", "The agenda says reevaluate: availability, workload and study-abroad flexibility.", 14)] }),
             ex("ana", "The review covers three areas: course availability, writing workload, and options for students abroad.", "https://roosevelt.ucsd.edu", { stars: 7, h: 9 }) ] },
  { id: "roo-0115-2", title: "Multilingual Basic Needs resources", summary: "Proposal to make Basic Needs Center applications, eligibility information, and resource guides available in multiple languages.", options: SUPPORT,
    posts: [ op("ana", "Builds on December's multilingual vote. Basic needs is the most important place to start.", { stars: 12, h: 21 }),
             q("riley", "Would the applications themselves be translated, or just the guides?", { stars: 5, h: 12 }),
             op("anon", "Yes. Some students don't apply because the forms are confusing.", { stars: 9, h: 6 }) ] },
  { id: "roo-0115-3", title: "International student financial assistance", summary: "Consider establishing additional emergency financial resources for international students who may not qualify for certain forms of financial aid.", options: SUPPORT,
    posts: [ op("anon", "International students often can't get the same aid. A dedicated fund would be fair.", { stars: 15, h: 20 }),
             q("riley", "Where would the money come from?", { stars: 6, h: 13, replies: [R("ana", "The agenda doesn't say. Good thing to ask at the meeting.", 12)] }),
             op("ana", "Even a small emergency fund would help with things like a sudden flight home.", { stars: 8, h: 7 }) ] },
  { id: "roo-0115-4", title: "Cultural representation at Sun God Festival", summary: "Proposal to incorporate a greater variety of cultural performances, music genres, and student organizations into Sun God Festival programming.", options: SUPPORT,
    posts: [ op("riley", "More genres would make Sun God feel like it's for everyone.", { stars: 11, h: 19 }),
             op("ana", "Ties in with Sixth's student performer idea. Student cultural orgs could fill those slots.", { stars: 9, h: 11 }),
             q("anon", "Would this reduce the main headliner budget?", { stars: 5, h: 4 }) ] }
]},

/* ======================= SIXTH ======================= */
{ id: "six-1209", body: "Sixth College Council", college: "Sixth", date: "2026-12-09", time: "16:00", location: "[Location]", items: [
  { id: "six-1209-1", title: "Sun God Festival student performers", summary: "Proposal to reserve a portion of the festival lineup for UCSD student musicians, dancers, and performers.", options: SUPPORT,
    outcome: { result: "Recommended to AS", councilVote: "9–1", students: { A: 80, B: 11, N: 9, votes: 90 } },
    posts: [ op("mia", "Student performers bring their friends. That's a bigger crowd than you'd think.", { stars: 15, h: 100 }),
             q("theo", "How would they pick which students perform?", { stars: 6, h: 94 }) ] },
  { id: "six-1209-2", title: "Triton Center creative spaces", summary: "Consider recommending that the Triton Center include dedicated spaces for student exhibitions, performances, and collaborative projects.", options: SUPPORT,
    outcome: { result: "Recommended", councilVote: "10–0", students: { A: 78, B: 9, N: 13, votes: 63 } },
    posts: [ op("theo", "There's almost nowhere on campus to show student art. This would fill that gap.", { stars: 11, h: 98 }),
             op("mia", "Make it bookable by any student, not just orgs.", { stars: 8, h: 92 }) ] },
  { id: "six-1209-3", title: "Digital media equipment access", summary: "Proposal to establish an equipment rental program for cameras, microphones, and other creative technology.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "8–2", students: { A: 73, B: 15, N: 12, votes: 58 } },
    posts: [ op("mia", "Film students and hobbyists would both use this.", { stars: 9, h: 96 }),
             q("theo", "Who's responsible if something breaks?", { stars: 5, h: 90 }) ] }
]},
{ id: "six-0119", body: "Sixth College Council", college: "Sixth", date: "2027-01-19", time: "16:00", location: "[Location]", items: [
  { id: "six-0119-1", title: "Culture, Art, and Technology writing reform", summary: "Proposal to expand the Culture, Art, and Technology (CAT) curriculum to include additional topics related to artificial intelligence, digital privacy, social media, and emerging technologies.", options: SUPPORT,
    posts: [ op("theo", "AI and privacy are exactly what CAT should be about right now.", { stars: 13, h: 22 }),
             q("mia", "Would existing topics be dropped to make room?", { stars: 6, h: 15, replies: [R("theo", "The proposal says expand, so maybe added rather than swapped.", 14)] }),
             ex("theo", "Per the agenda, the new topics are AI, digital privacy, social media and emerging technologies.", "https://sixth.ucsd.edu", { stars: 7, h: 9 }) ] },
  { id: "six-0119-2", title: "Triton Center student innovation space", summary: "Proposal to recommend the establishment of a student innovation space within the Triton Center, providing access to creative technology, collaborative workspaces, and project development resources.", options: SUPPORT,
    posts: [ op("mia", "Follows December's creative spaces vote. A maker space would get a lot of use.", { stars: 12, h: 21 }),
             q("theo", "Would non-Sixth students be able to use it?", { stars: 7, h: 13 }),
             op("anon", "Hope it has long hours. Project work happens at night.", { stars: 6, h: 6 }) ] },
  { id: "six-0119-3", title: "Sun God Festival student artist initiative", summary: "Consider reserving a portion of the Sun God Festival performance lineup for UCSD student musicians, dancers, DJs, and other performers.", options: SUPPORT,
    posts: [ op("mia", "Same idea as December, now with DJs added. Still a yes from me.", { stars: 10, h: 20 }),
             q("theo", "Did AS respond to the December recommendation?", { stars: 8, h: 12, replies: [R("mia", "Not yet as far as I know. That's why it's back.", 11)] }),
             op("anon", "A student stage between the big sets would be perfect.", { stars: 7, h: 5 }) ] },
  { id: "six-0119-4", title: "Artificial intelligence in academic coursework", summary: "Proposal to recommend clearer guidelines regarding the acceptable use of artificial intelligence tools in writing assignments and other academic coursework.", options: SUPPORT,
    posts: [ op("theo", "Every class has different AI rules. One clear baseline would reduce a lot of stress.", { stars: 16, h: 22 }),
             q("anon", "Would this make AI use stricter or looser?", { stars: 9, h: 14, replies: [R("mia", "It asks for clearer guidelines, not a specific direction.", 13)] }),
             op("mia", "Clear rules protect students from accidental integrity violations.", { stars: 11, h: 8 }) ] }
]},

/* ======================= SEVENTH ======================= */
{ id: "sev-1210", body: "Seventh College Council", college: "Seventh", date: "2026-12-10", time: "17:00", location: "[Location]", items: [
  { id: "sev-1210-1", title: "Sustainable student housing", summary: "Proposal to implement energy-efficient lighting and water conservation measures in residential buildings.", options: SUPPORT,
    outcome: { result: "Recommended", councilVote: "9–0", students: { A: 83, B: 6, N: 11, votes: 67 } },
    posts: [ op("zoe", "Easy win. Motion-sensor lights in hallways alone would save a lot.", { stars: 10, h: 76 }),
             q("noah", "Would this raise housing costs?", { stars: 6, h: 70 }) ] },
  { id: "sev-1210-2", title: "Campus community garden", summary: "Consider allocating space and funding for a student-maintained community garden.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "8–1", students: { A: 79, B: 10, N: 11, votes: 71 } },
    posts: [ op("noah", "I'd volunteer for this. Great way to meet people.", { stars: 12, h: 74 }),
             op("zoe", "Needs a plan for summer, when most students leave.", { stars: 9, h: 68 }) ] },
  { id: "sev-1210-3", title: "Triton Center environmental impact", summary: "Review recommendations for sustainable landscaping, waste management, and energy conservation at the Triton Center.", options: SUPPORT,
    outcome: { result: "Recommended", councilVote: "9–0", students: { A: 75, B: 8, N: 17, votes: 52 } },
    posts: [ op("zoe", "New buildings are the easiest place to get sustainability right from the start.", { stars: 8, h: 72 }),
             q("noah", "Is the Triton Center already being built?", { stars: 4, h: 66 }) ] }
]},
{ id: "sev-0120", body: "Seventh College Council", college: "Seventh", date: "2027-01-20", time: "17:00", location: "[Location]", items: [
  { id: "sev-0120-1", title: "Synthesis writing program expansion", summary: "Proposal to expand the Synthesis (SYN) curriculum to address additional contemporary global challenges, including artificial intelligence, housing insecurity, public health, and climate change.", options: SUPPORT,
    posts: [ op("zoe", "Housing insecurity is something a lot of us live with. It belongs in SYN.", { stars: 12, h: 22 }),
             q("noah", "Would this make SYN longer or just change the topics?", { stars: 6, h: 15 }),
             ex("zoe", "The proposal adds four topics: AI, housing insecurity, public health and climate change.", "https://seventh.ucsd.edu", { stars: 7, h: 9 }) ] },
  { id: "sev-0120-2", title: "Basic Needs Center community garden partnership", summary: "Proposal to establish a student-operated community garden that contributes fresh produce to campus food assistance programs.", options: SUPPORT,
    posts: [ op("noah", "Connects December's garden vote to food assistance. Love that.", { stars: 13, h: 21 }),
             q("zoe", "How much food could one garden actually grow?", { stars: 7, h: 13, replies: [R("noah", "Probably a supplement, not a main source. Still fresh produce.", 12)] }),
             op("anon", "Fresh produce is the hardest thing to get through food assistance.", { stars: 9, h: 6 }) ] },
  { id: "sev-0120-3", title: "Residential laundry fee reform", summary: "Consider advocating for reduced laundry costs or the inclusion of laundry services within existing student housing fees.", options: SUPPORT,
    posts: [ op("noah", "Laundry adds up fast. Including it in housing would be simpler.", { stars: 14, h: 20 }),
             q("zoe", "Wouldn't including it just raise housing fees for everyone?", { stars: 9, h: 12, replies: [R("noah", "Maybe, but people who do more laundry would stop paying more.", 11)] }),
             op("anon", "Reduced cost works for me. Bundling feels like a hidden increase.", { stars: 6, h: 5 }) ] },
  { id: "sev-0120-4", title: "Sustainable Sun God Festival operations", summary: "Proposal to require additional waste reduction measures, reusable water stations, and environmentally responsible food vendors at Sun God Festival.", options: SUPPORT,
    posts: [ op("zoe", "Muir made a similar recommendation in December. Colleges should push this together.", { stars: 11, h: 19 }),
             q("noah", "Can a college council require anything at Sun God?", { stars: 7, h: 11, replies: [R("zoe", "It can recommend it to AS. AS runs the festival.", 10)] }),
             op("anon", "Water refill stations would help with heat and cut plastic at the same time.", { stars: 8, h: 4 }) ] }
]},

/* ======================= EIGHTH ======================= */
{ id: "eig-1211", body: "Eighth College Council", college: "Eighth", date: "2026-12-11", time: "17:00", location: "[Location]", items: [
  { id: "eig-1211-1", title: "Student mental health resources", summary: "Proposal to expand wellness programs, peer support services, and mental health workshops.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "11–0", students: { A: 89, B: 4, N: 7, votes: 94 } },
    posts: [ op("ella", "Peer support is often easier to reach out to than a counselor. More of it please.", { stars: 16, h: 30 }),
             q("jay", "Would workshops be at times people can actually attend?", { stars: 6, h: 24 }) ] },
  { id: "eig-1211-2", title: "Community volunteer partnerships", summary: "Consider establishing partnerships with local nonprofit organizations to provide students with additional volunteer opportunities.", options: SUPPORT,
    outcome: { result: "Approved", councilVote: "10–1", students: { A: 76, B: 11, N: 13, votes: 63 } },
    posts: [ op("jay", "Fits Eighth's community focus. Easy way to get involved.", { stars: 9, h: 28 }),
             op("ella", "Transportation to volunteer sites needs to be part of the plan.", { stars: 8, h: 22 }) ] },
  { id: "eig-1211-3", title: "Student housing affordability", summary: "Proposal to advocate for more affordable housing options and increased transparency regarding housing costs.", options: SUPPORT,
    outcome: { result: "Moved to Jan 21", councilVote: "Continued", students: { A: 87, B: 5, N: 8, votes: 102 }, note: { text: "We'll bring a more specific proposal back in January.", by: "Council chair (sample)" } },
    posts: [ op("anon", "Rent is the reason I work 20 hours a week. Anything helps.", { stars: 21, h: 26 }),
             q("jay", "What does more transparency mean in practice?", { stars: 7, h: 20 }) ] }
]},
{ id: "eig-0121", body: "Eighth College Council", college: "Eighth", date: "2027-01-21", time: "17:00", location: "[Location]", items: [
  { id: "eig-0121-1", title: "Critical Community Engagement curriculum review", summary: "Proposal to expand Critical Community Engagement (CCE) course offerings and provide additional opportunities for students to complete community-based projects with local organizations.", options: SUPPORT,
    posts: [ op("ella", "Working with a real organization was the best part of CCE for me.", { stars: 11, h: 22 }),
             q("jay", "Would this connect to the volunteer partnerships approved in December?", { stars: 7, h: 15, replies: [R("ella", "It would make sense. Worth asking at the meeting.", 14)] }),
             ex("ella", "The proposal asks for more CCE sections and more community-based project options.", "https://eighth.ucsd.edu", { stars: 6, h: 9 }) ] },
  { id: "eig-0121-2", title: "Basic Needs Center operating hours", summary: "Proposal to extend Basic Needs Center operating hours into evenings and weekends to accommodate students with employment and academic obligations.", options: SUPPORT,
    posts: [ op("anon", "I work during the day, so I've never been able to go. Evening hours would change that.", { stars: 17, h: 21 }),
             q("jay", "Would weekend hours need new staff?", { stars: 6, h: 13 }),
             ex("chris", "Longer hours usually mean more staff or volunteers. That cost is the main question.", "https://basicneeds.ucsd.edu", { stars: 7, h: 7 }) ] },
  { id: "eig-0121-3", title: "Student housing affordability", summary: "Proposal to advocate for limitations on annual student housing cost increases and greater transparency regarding residential fees.", options: SUPPORT,
    posts: [ op("ella", "Back from December with a clearer ask: cap the yearly increase. Much better.", { stars: 15, h: 22 }),
             q("jay", "Is a cap something the council can get, or only ask for?", { stars: 8, h: 14, replies: [R("ella", "Only ask for. It's advocacy to housing and the campus.", 13)] }),
             op("anon", "Knowing the cost two years ahead would help so much with planning.", { stars: 10, h: 6 }) ] },
  { id: "eig-0121-4", title: "Triton Center community engagement programs", summary: "Consider recommending that the Triton Center provide dedicated resources for volunteer programs, community partnerships, and student-led outreach initiatives.", options: SUPPORT,
    posts: [ op("jay", "Every college has asked for something at the Triton Center. Hope there's room for all of it.", { stars: 12, h: 20 }),
             op("ella", "A home base for outreach would help student orgs a lot.", { stars: 8, h: 11 }),
             q("anon", "Is there a full plan for the Triton Center we can read?", { stars: 6, h: 4 }) ] }
]}

];

/* Optional: the AS Senate meets Wednesdays at 6:00 pm, Price Center East Forum (as.ucsd.edu/senate/meetings.html).
   Add AS Senate meetings here if you want them on the calendar; agenda items for them should be marked as samples too. */
