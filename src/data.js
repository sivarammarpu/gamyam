// Countries, and the sample people shown until a real backend is connected.
const CODES = 'AF AL DZ AR AM AU AT AZ BH BD BY BE BT BO BA BR BG KH CM CA CL CN CO CR HR CU CY CZ DK DO EC EG EE ET FI FR GE DE GH GR GT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KW KG LA LV LB LT LU MY MV ML MT MU MX MD MN ME MA MZ MM NA NP NL NZ NI NG MK NO OM PK PA PY PE PH PL PT QA RO RU RW SA SN RS SG SK SI ZA KR ES LK SD SE CH SY TW TJ TZ TH TN TR UG UA AE GB US UY UZ VE VN YE ZM ZW'.split(' ');
const names = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = c => names.of(c);
export const COUNTRIES = CODES.map(c => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
export const flag = c => String.fromCodePoint(...[...c].map(x => 0x1F1A5 + x.charCodeAt(0)));

// [name, country, all-time stars, stars in the last 7 days]
export const PEOPLE = [
  ['Yuki H.', 'JP', 148, 11], ['Ananya R.', 'IN', 141, 14], ['Lucas M.', 'BR', 133, 4], ['Amara O.', 'NG', 126, 15],
  ['Sofia L.', 'ES', 118, 7], ['Karthik V.', 'IN', 112, 10], ['Hannah B.', 'DE', 104, 3], ['Minh T.', 'VN', 97, 12],
  ['Grace W.', 'KE', 91, 6], ['Omar F.', 'EG', 86, 1], ['Chloe D.', 'FR', 79, 8], ['Priya S.', 'IN', 74, 5],
  ['Noah K.', 'US', 70, 0], ['Elif A.', 'TR', 66, 9], ['Diego P.', 'MX', 61, 3], ['Harsha N.', 'IN', 57, 7],
  ['Ji-woo P.', 'KR', 52, 4], ['Emma J.', 'GB', 48, 11], ['Rahim U.', 'BD', 44, 2], ['Zanele M.', 'ZA', 40, 6],
  ['Sneha K.', 'IN', 36, 3], ['Liam C.', 'CA', 33, 1], ['Putri A.', 'ID', 29, 5], ['Marta W.', 'PL', 26, 0],
  ['Teja G.', 'IN', 23, 4], ['Ali R.', 'PK', 20, 2], ['Ruby T.', 'AU', 17, 3], ['Nimal J.', 'LK', 14, 1],
  ['Bhavani P.', 'IN', 12, 2], ['Oskar N.', 'SE', 10, 0], ['Leila S.', 'MA', 8, 3], ['Sai D.', 'IN', 6, 1],
  ['Camila V.', 'CO', 5, 1], ['Aung K.', 'MM', 3, 0], ['Nikhil B.', 'IN', 2, 1], ['Tara O.', 'IE', 1, 1],
].map(([name, country, all, week], i) => ({ id: 'p' + i, name, country, all, week }));

// Public goals. days = length of the goal, done/target = how far that person is.
export const FEED = [
  ['p1', 'Solve 100 DSA problems', 64, 100, 'problems', 60, 212],
  ['p3', 'Run my first 10 km', 7, 10, 'km', 28, 148],
  ['p7', 'Learn 300 Japanese words', 180, 300, 'words', 45, 96],
  ['p5', 'Publish 12 YouTube videos', 5, 12, 'videos', 84, 133],
  ['p10', 'Read every night for a week', 4, 7, 'nights', 7, 301],
  ['p15', 'Finish the AWS Cloud Practitioner course', 9, 14, 'modules', 21, 77],
  ['p8', 'Save something every day for a month', 19, 30, 'days', 30, 164],
  ['p17', 'Walk 5 trails near my town', 2, 5, 'trails', 40, 58],
  ['p2', '1000 push-ups in a month', 640, 1000, 'push-ups', 30, 189],
  ['p24', 'Sketch one face a day', 3, 7, 'sketches', 7, 45],
  ['p13', 'Cook at home for 7 days', 5, 7, 'days', 7, 120],
  ['p20', 'Write 5 SQL practice tests', 1, 5, 'tests', 14, 83],
  ['p11', 'Track every expense this month', 12, 30, 'days', 30, 92],
  ['p22', 'Visit 3 museums', 1, 3, 'museums', 30, 37],
].map(([by, title, done, target, unit, days, joined], i) => ({ id: 'f' + i, by, title, done, target, unit, days, joined }));

// Finished goals waiting for a third approval.
export const PROOFS = [
  ['p14', 'Cycle 100 km in a week', 7, 5, 'Rode six mornings, 104 km in total. Longest ride was 26 km on Sunday.'],
  ['p20', 'Finish a Python basics course', 30, 22, 'All 18 lessons done and the final quiz passed with 41 out of 50.'],
  ['p9', 'No phone after 10 pm for a week', 7, 1, 'Done! Easy one.'],
  ['p25', 'Write a short story', 14, 12, '2,300 words about a night bus driver. Shared it with my college reading group.'],
  ['p21', 'Read 12 books this year', 365, 340, 'Finished the last one yesterday. The full list, with one line about each, is on my shelf post.'],
].map(([by, title, days, took, note], i) => ({ id: 'r' + i, by, title, days, took, note }));
