/* Civic Lens, UCSD edition: more sample discussion for the December (past) meetings.
   Written by our team as SAMPLE CONTENT, like meetings-data.js. Uses the same helpers (q, op, ex, R)
   and the same people. Load after meetings-data.js. Keys are agenda item ids. */
const PAST_EXTRA = {
  /* Revelle, Dec 3 */
  "rev-1203-1": [ ex("devon", "The agenda limits this to midterms and finals weeks, not the whole quarter.", "https://revelle.ucsd.edu", { stars: 8, h: 205 }),
                  op("anon", "Please keep at least one room silent. The group rooms get loud late at night.", { stars: 6, h: 199 }) ],
  "rev-1203-2": [ q("maya", "How much extra money are we talking about?", { stars: 7, h: 209, replies: [R("devon", "The agenda didn't give a number, just the three areas it would go to.", 204)] }),
                  op("anon", "Hydration stations every year please. Last year the lines were huge.", { stars: 11, h: 200 }) ],
  "rev-1203-3": [ op("devon", "Evening and weekend sessions matter more than adding more daytime slots.", { stars: 9, h: 207 }),
                  ex("maya", "Peer-led programs are run by trained students, so funding mostly pays tutor hours.", "https://revelle.ucsd.edu", { stars: 6, h: 198 }) ],
  /* Muir, Dec 4 */
  "muir-1204-1": [ ex("lena", "Reusable container programs usually work with a deposit or a check-out system.", "https://muir.ucsd.edu", { stars: 9, h: 184 }),
                   op("anon", "Fine with it as long as there are enough return spots.", { stars: 7, h: 178 }) ],
  "muir-1204-2": [ q("lena", "Would the charging stations be covered so they work when it rains?", { stars: 4, h: 183 }),
                   op("anon", "More seating outside the dining hall would help at lunch.", { stars: 8, h: 176 }) ],
  "muir-1204-3": [ op("sam", "Clear signs on each bin would help more than more bins.", { stars: 9, h: 182, replies: [R("lena", "Signs and volunteers both. People guess when they're in a hurry.", 179)] }),
                   ex("lena", "This item was a recommendation to AS, since AS runs the festival.", "https://muir.ucsd.edu", { stars: 5, h: 175 }) ],
  /* Marshall, Dec 5 */
  "mar-1205-1": [ ex("luis", "The proposal is about low-cost options on the regular menu, not a separate program.", "https://marshall.ucsd.edu", { stars: 8, h: 160 }),
                  op("anon", "I skip meals near the end of the quarter when my dining dollars run low.", { stars: 13, h: 155 }) ],
  "mar-1205-2": [ q("priya", "Which buildings would get changes first?", { stars: 5, h: 162, replies: [R("luis", "The agenda didn't list buildings yet. Worth asking at the meeting.", 158)] }),
                  op("anon", "Benches along the longer walks would help a lot of people.", { stars: 7, h: 154 }) ],
  "mar-1205-3": [ op("priya", "Supporting it, but I want to see the actual plan before the next vote.", { stars: 8, h: 159 }),
                  ex("luis", "This was a recommendation, so the council asked for priorities without setting a budget.", "https://marshall.ucsd.edu", { stars: 5, h: 152 }) ],
  /* Warren, Dec 7 */
  "war-1207-1": [ ex("kai", "Evening routes matter most for students coming back from late labs.", "https://transportation.ucsd.edu", { stars: 9, h: 130 }),
                  op("anon", "I'd use the shuttle more if I knew when the next one was coming.", { stars: 10, h: 116 }) ],
  "war-1207-2": [ q("jordan", "Would rentals be free or cost something?", { stars: 6, h: 136, replies: [R("kai", "The agenda didn't say. Free for short loans would make sense.", 132)] }),
                  op("anon", "Chargers to borrow would honestly be enough for me.", { stars: 8, h: 125 }) ],
  "war-1207-3": [ q("kai", "Would this add fines for parking in the wrong place?", { stars: 7, h: 134 }),
                  ex("jordan", "The council tabled it to get more input on enforcement before deciding.", "https://warren.ucsd.edu", { stars: 6, h: 110 }) ],
  /* Roosevelt, Dec 8 */
  "roo-1208-1": [ ex("riley", "The proposal covers two things: more orientation programs and more academic resources.", "https://roosevelt.ucsd.edu", { stars: 7, h: 108 }),
                  op("anon", "A mentor in my major would have helped more than another info session.", { stars: 9, h: 100 }) ],
  "roo-1208-2": [ q("riley", "Would it be free for students?", { stars: 6, h: 110, replies: [R("ana", "It would be paid for from student activity funds, so likely free at the door.", 106)] }),
                  op("anon", "Please hold it somewhere with shade.", { stars: 5, h: 98 }) ],
  "roo-1208-3": [ op("riley", "Even the key pages would help, like housing and financial aid.", { stars: 8, h: 107 }),
                  ex("ana", "It was a recommendation, so it asks campus offices to add languages.", "https://roosevelt.ucsd.edu", { stars: 6, h: 96 }) ],
  /* Sixth, Dec 9 */
  "six-1209-1": [ ex("theo", "This was a recommendation to AS, which books the festival lineup.", "https://sixth.ucsd.edu", { stars: 7, h: 84 }),
                  op("anon", "Short student sets between the big acts would keep people around.", { stars: 9, h: 76 }) ],
  "six-1209-2": [ q("mia", "Would student orgs need to pay to use the spaces?", { stars: 5, h: 86, replies: [R("theo", "The agenda didn't say. Free booking would make it fair for small groups.", 82)] }),
                  op("anon", "A wall for rotating student art would be easy to start with.", { stars: 6, h: 74 }) ],
  "six-1209-3": [ ex("theo", "The program would let students borrow cameras, microphones and similar gear.", "https://sixth.ucsd.edu", { stars: 6, h: 83 }),
                  op("anon", "Short loan times would let more people use the gear.", { stars: 5, h: 72 }) ],
  /* Seventh, Dec 10 */
  "sev-1210-1": [ ex("zoe", "The proposal names two areas: energy-efficient lighting and water use.", "https://seventh.ucsd.edu", { stars: 6, h: 60 }),
                  op("anon", "Low-flow showers are fine as long as the water pressure is OK.", { stars: 8, h: 52 }) ],
  "sev-1210-2": [ q("zoe", "Who would look after it during finals and breaks?", { stars: 7, h: 62, replies: [R("noah", "Maybe a rotating volunteer list, like a club.", 58)] }),
                  op("anon", "I'd join just for the herbs.", { stars: 5, h: 50 }) ],
  "sev-1210-3": [ op("noah", "Native plants would save water and look good.", { stars: 7, h: 61 }),
                  ex("zoe", "This was a recommendation, so it asks for these features without paying for them.", "https://seventh.ucsd.edu", { stars: 5, h: 48 }) ],
  /* Eighth, Dec 11 */
  "eig-1211-1": [ ex("ella", "The proposal covers three things: wellness programs, peer support and workshops.", "https://eighth.ucsd.edu", { stars: 8, h: 18 }),
                  op("anon", "Evening drop-in hours would help people who work during the day.", { stars: 10, h: 12 }) ],
  "eig-1211-2": [ q("ella", "Would volunteer hours count for anything, like a certificate?", { stars: 5, h: 20, replies: [R("jay", "Not mentioned yet. Could be a nice addition.", 16)] }),
                  op("anon", "Weekend options please. Weekdays are packed.", { stars: 6, h: 10 }) ],
  "eig-1211-3": [ ex("ella", "This is advocacy: the council would ask housing for lower costs and clearer pricing.", "https://eighth.ucsd.edu", { stars: 9, h: 19 }),
                  op("jay", "A clear list of every fee before signing would already help a lot.", { stars: 11, h: 9 }) ]
};
