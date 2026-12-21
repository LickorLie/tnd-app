# Genereert supabase/2026-12-21_agenda_bronnen.sql
P=[ # name, city, country, region, category, url, lat, lng, desc
("Club Le Baron","Heerewaarden","NL","Gelderland","Club","https://www.clublebaron.nl/agenda/",51.82,5.39,"Couples club open every day, themed days and evenings."),
("Ultimate Dream","Beek en Donk","NL","Noord-Brabant","Club","https://www.ultimate-dream.nl/agenda-ud/",51.53,5.63,"Swingers and BDSM club between Eindhoven and Helmond, with restaurant and whirlpools."),
("Fata Morgana","Muiden","NL","Noord-Holland","Club","https://www.fata-morgana.nl/",52.33,5.07,"Converted farmhouse on three floors with restaurant, sauna and whirlpool. No single men."),
("Fun4Two","Moordrecht","NL","Zuid-Holland","Club","https://www.fun4two.nl/programma/index.html",51.99,4.67,"All-inclusive luxury club with restaurant, wellness and themed nights."),
("Club Organza","Breukelen","NL","Utrecht","Club","https://www.cluborganza.nl/",52.17,5.00,"Dance-oriented club with a party atmosphere."),
("Club Showboat","Zaandijk","NL","Noord-Holland","Club","https://www.showboat.eu/events",52.47,4.81,"Swingers club on a boat, all-in food and drinks, themed evenings."),
("Sauna Javali","Heerhugowaard","NL","Noord-Holland","Sauna","https://www.saunajavali.nl/events/categorie/aankomende/",52.67,4.83,"Wellness with saunas, hammam, lounges, bar and garden."),
("Club Paradise","Amsterdam","NL","Noord-Holland","Club","https://club-paradise.nl/events/",52.39,4.89,"Amsterdam club with sauna, steam bath, dance floor and play areas."),
("Sameplace","Amsterdam","NL","Noord-Holland","Bar","https://sameplace.nl/agenda/",52.37,4.87,"Erotic café since 1997 with bar, dance floor and basement play rooms."),
("Eroroma","Zwinderen","NL","Drenthe","Club","https://eroroma.nl/pages/nl/de-parenclub.php",52.70,6.68,"Couples club with Roman bath theme and jacuzzis."),
("Pleasure2gether","Sittard","NL","Limburg","Club","https://www.pleasure2gether.nl/kalender.php",51.01,5.86,"Couples and singles club with bar, relax rooms and weekend buffet."),
("Stiletto-Club","Tilburg","NL","Noord-Brabant","Party","https://www.stiletto-club.nl/",51.56,5.09,"Themed party nights at DHG Tilburg."),
("Kinky On The Beach","Culemborg","NL","Gelderland","Party","https://www.kinkyonthebeach.eu/site/",51.95,5.23,"Kinky parties with strict leather, latex and rubber dress code."),
("Crazyland","Zaandam","NL","Noord-Holland","Party","https://crazyland.org/agenda/",52.44,4.83,"Sexy parties and the Crazy Wonderland festival."),
("Wasteland","Amsterdam","NL","Noord-Holland","Party","https://www.wasteland.nl/",52.39,4.85,"International fetish and fantasy party with art, fashion and music."),
("Madame Homard","Secret locations","NL",None,"Party","https://madamehomard.nl/evenementen/",None,None,"Sensual dance parties at secret locations across Europe."),
("Be Privileged","Secret location","NL","Noord-Holland","Party","https://www.beprivileged.nl/events/",None,None,"Members community with themed events at secret locations."),
("Big Little Secrets","Amsterdam","NL","Noord-Holland","Party","https://biglittle-secrets.nl/events/",52.37,4.90,"Intimate adults-only get-togethers at special locations."),
("Caviar de la Nuit","Secret locations","BE",None,"Party","https://www.caviardelanuit.com/events",None,None,"Application-only community for couples, events at historic venues."),
("Club Luxoria","Wagenborgen","NL","Groningen","Club","https://clubluxoria.nl/calendar",53.25,6.94,"Welcoming club, used to German-speaking guests."),
("Club Monique","Wieringerwerf","NL","Noord-Holland","Club",None,52.85,5.03,"Locally oriented social club."),
("Club Mystique","Rucphen","NL","Noord-Brabant","Club",None,51.53,4.56,"Social club with a regional focus."),
("Club Eroxx","Balen","BE","Antwerpen","Club","https://eroxx.be/pages/events",51.17,5.17,"Club for couples and adults with themed parties."),
("Club Amai","Meer","BE","Antwerpen","Club","https://www.clubamai.be/agenda",51.45,4.74,"Club for couples and single women meeting single men."),
("Bornedries","Sint-Truiden","BE","Limburg (BE)","Club","https://www.bornedries.be/upcoming-events/",50.82,5.19,"Large couples club with 22 themed rooms, wellness and disco."),
("Euphoria","Dendermonde","BE","Oost-Vlaanderen","Sauna","https://www.erosauna-euphoria.be/",51.03,4.10,"Private wellness on the Schelde with sauna, hammam, pool and jacuzzi. 21+."),
("Acanthus","Harelbeke (Hulste)","BE","West-Vlaanderen","Club","https://www.acanthus.be/",50.89,3.29,"Private erotic club with dance evenings for singles and couples."),
("Landgoed De Zaar","Grubbenvorst (Venlo)","NL","Limburg","Club","https://dezaar.nl/",51.42,6.15,"Estate near Venlo for couples, single ladies and a select group of single men."),
("Striptopia","Amsterdam","NL","Noord-Holland","Party","https://www.melkweg.nl/nl/agenda/?q=striptopia",52.36,4.88,"Queer dance and performance party at Melkweg."),
("Fetish Club 78","Belgium","BE",None,"Club","https://fetishclub78.be/calendar/",None,None,"Volunteer-run BDSM association with play evenings."),
]
V={p[0]:p for p in P}
E_=[ # venue, title, start local (bijgewerkt 7 dec 2026)
('Fun4Two','Christmas Party','2026-12-26 18:00','https://www.fun4two.nl/fun4two-christmas-party_26.html'),
('Fun4Two','Swingers Sunday · Boxing Day Edition','2026-12-27 16:00','https://www.fun4two.nl/programma/index.html'),
('Fun4Two','NYE Glitter Ball','2026-12-31 21:00','https://www.fun4two.nl/fun4two-glitterball_26.html'),
('Club Paradise','Couples Paradise · After Xmas','2026-12-27 15:00','https://club-paradise.nl/events/couples-paradise-after-xmas/'),
('Club Paradise','Couples Paradise · New Year in Paradise','2027-01-02 21:00','https://club-paradise.nl/events/couples-paradise-new-year-in-paradise-%e2%9c%a8/'),
('Club Paradise','Kinky Jungle IV','2027-03-13 20:00','https://kinkyjungle.nl/'),
('Ultimate Dream','Ultimate FemDom Gala','2026-12-27 14:00','https://www.ultimate-dream.nl/bdsm/ultimate-femdom-gala-2026/'),
('Ultimate Dream','Ultimate NYE · The Midnight Playground','2026-12-31 20:00','https://www.ultimate-dream.nl/swingers/ultimate-nye-the-midnight-playground-31-12/'),
('Ultimate Dream','Free Play · New Year Drinks','2027-01-09 13:00','https://www.ultimate-dream.nl/bdsm/ultimate-free-play-nieuwjaarsborrel-2027-09-01/'),
('Ultimate Dream','Ultimate MILF Evening','2027-01-15 19:00','https://www.ultimate-dream.nl/swingers/ultimate-milf-evening-15-01/'),
('Ultimate Dream','Ultimate Kink & Swing','2027-01-16 20:00','https://www.ultimate-dream.nl/swingers/ultimate-kink-swing-16-01/'),
('Ultimate Dream','Ultimate Free Play','2027-01-22 19:00','https://www.ultimate-dream.nl/bdsm/ultimate-free-play-22-01/'),
('Ultimate Dream','Ultimate Swingers Party','2027-01-23 20:00','https://www.ultimate-dream.nl/swingers/ultimate-swingers-party-16-01/'),
('Ultimate Dream','Ultimate Threshold','2027-01-24 14:00','https://www.ultimate-dream.nl/bdsm/ultimate-threshold-24-01/'),
('Ultimate Dream','Ultimate MILF Evening','2027-01-29 19:00','https://www.ultimate-dream.nl/swingers/ultimate-milf-evening-29-01/'),
('Club Organza','Christmas Trance Classics Party','2026-12-26 15:00','https://www.cluborganza.nl/event/christmas-trance-classics-party/'),
('Club Organza','Kinky Paradise','2027-01-09 20:00','https://www.cluborganza.nl/event/kinky-paradise/'),
('Club Organza','De Aftrap 2027','2027-01-16 20:00','https://www.cluborganza.nl/event/de-aftrap-2027/'),
('Club Organza','Hot Coco & Cream Party','2027-01-23 21:00','https://www.cluborganza.nl/event/hot-coco-cream-party-3/'),
('Club Showboat','Saturday night','2026-12-26 20:00','https://www.showboat.eu/events/zaterdagavond-26-december-copy'),
('Pleasure2gether','Massage evening','2026-12-23 19:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Orgy afternoon','2026-12-27 14:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','After X-mas party','2026-12-27 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Surprise party','2026-12-28 13:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether',"New Year's Eve party",'2026-12-31 21:00','https://www.pleasure2gether.nl/kalender.php'),
# --- nieuw 21 dec 2026 ---
('Ultimate Dream','Ultimate Young (couples & ladies up to 40)','2027-01-30 20:00','https://www.ultimate-dream.nl/swingers/ultimate-young-30-01/'),
('Ultimate Dream','Ultimate Bound Men','2027-01-31 14:00','https://www.ultimate-dream.nl/bdsm/ultimate-bound-men-31-01/'),
('Fata Morgana','Hot Erotic Mega Party','2027-01-02 21:00','https://www.fata-morgana.nl/'),
('Club Organza','Empire Nox · The Playground','2027-01-30 20:00','https://www.cluborganza.nl/event/the-playground-a-night-beyond-desire/'),
('Club Organza','Kinky Paradise · Sweet Sins','2027-02-06 20:00','https://www.cluborganza.nl/event/kinky-paradise-sweet-sins/'),
('Club Showboat',"New Year's Eve",'2026-12-31 20:00','https://www.showboat.eu/events/donderdag-31-december-copy'),
('Club Showboat',"New Year's Day",'2027-01-01 20:00','https://www.showboat.eu/events/vrijdag-1-januari-2027-copy'),
('Sauna Javali','Mixed day','2027-01-02 12:00','https://www.saunajavali.nl/event/zaterdag-02-januari-2027-gemengde-dag/'),
('Sauna Javali','Mixed Friday evening','2027-01-08 17:00','https://www.saunajavali.nl/event/vrijdag-8-januari-2027-gemende-vrijdagavond/'),
('Sauna Javali','Mixed Saturday','2027-01-09 12:00','https://www.saunajavali.nl/event/zaterdag-09-januari-2027-gemengde-zaterdag/'),
('Sauna Javali','Mixed evening','2027-01-15 17:00','https://www.saunajavali.nl/event/vrijdag-15-januari-2027-gemengde-avond/'),
('Sauna Javali','Mixed day','2027-01-16 12:00','https://www.saunajavali.nl/event/zaterdag16-januari-2027-gemengde-dag/'),
('Sameplace','T&T Night','2026-12-23 21:00','https://sameplace.nl/agenda/'),
('Sameplace','Christmas Eve Party','2026-12-24 21:00','https://sameplace.nl/agenda/'),
('Sameplace','Christmas Party','2026-12-25 21:00','https://sameplace.nl/agenda/'),
('Sameplace','Boxing Day Party','2026-12-26 21:00','https://sameplace.nl/agenda/'),
('Sameplace','Sunday Couples Night','2026-12-27 22:00','https://sameplace.nl/agenda/'),
('Sameplace',"New Year's Eve",'2026-12-31 21:00','https://sameplace.nl/agenda/'),
('Club Amai','Bi & Trans Night','2026-12-23 20:00','https://www.clubamai.be/evenement/bi-en-travestie'),
('Club Amai','Fucking Saturday','2026-12-26 21:00','https://www.clubamai.be/evenement/fucking-saturday'),
('Club Amai','Hot Christmas Ladies Afternoon','2026-12-27 13:00','https://www.clubamai.be/evenement/hetekerstvrouwenmiddag'),
('Club Amai','Hot Housewives Afternoon','2026-12-28 13:00','https://www.clubamai.be/evenement/hete-housvrouwen-middag'),
('Club Amai',"New Year's Eve",'2026-12-31 20:30','https://www.clubamai.be/evenement/26nye27'),
('Bornedries','After Party','2027-01-01 19:00','https://www.bornedries.be/event/after-party/'),
('Bornedries','After Party','2027-01-02 19:00','https://www.bornedries.be/event/after-party-zaterdag/'),
('Bornedries','Rewind','2027-01-03 15:00','https://www.bornedries.be/event/rewind-januari-3/'),
('Bornedries','Your Birthday at BD','2027-01-08 19:00','https://www.bornedries.be/event/jouw-verjaardag-in-bd-januari-vijdag/'),
('Bornedries','Your Birthday at BD','2027-01-09 19:00','https://www.bornedries.be/event/jouw-verjaardag-in-bd-januari-zaterdag/'),
('Bornedries','Rewind','2027-01-10 15:00','https://www.bornedries.be/event/rewind-januari-10/'),
('Bornedries','Steamy Fridays','2027-01-15 19:00','https://www.bornedries.be/event/steamy-fridays/'),
('Bornedries',"Fabiola's Birthday",'2027-01-16 19:00','https://www.bornedries.be/event/fabiolas-bday-zaterdag/'),
('Bornedries','Rewind','2027-01-17 15:00','https://www.bornedries.be/event/rewind-januari-17/'),
('Bornedries','Candy Party','2027-01-22 19:00','https://www.bornedries.be/event/candy-party-vrijdag/'),
('Bornedries','Candy Party','2027-01-23 19:00','https://www.bornedries.be/event/candy-party-zaterdag/'),
('Bornedries','Candy Party','2027-01-24 15:00','https://www.bornedries.be/event/candy-party-zondag/'),
('Bornedries','Hoerenfuif','2027-01-29 19:00','https://www.bornedries.be/event/hoerenfuif-januari-29/'),
('Bornedries','Newbie Night','2027-01-30 19:00','https://www.bornedries.be/event/newbie-night-januari-2027/'),
('Bornedries','Rewind','2027-01-31 15:00','https://www.bornedries.be/event/rewind-januari-31/'),
('Bornedries','Your Birthday at BD','2027-02-05 19:00','https://www.bornedries.be/event/jouw-verjaardag-in-bd-februari-vrijdag/'),
('Bornedries','Your Birthday at BD','2027-02-06 19:00','https://www.bornedries.be/event/jouw-verjaardag-in-bd-februari-zaterdag/'),
('Bornedries','Rewind','2027-02-07 15:00','https://www.bornedries.be/event/rewind-februari-7/'),
('Bornedries',"F*ck Valentine",'2027-02-12 19:00','https://www.bornedries.be/event/fk-valentine/'),
('Bornedries',"F*ck Valentine",'2027-02-13 19:00','https://www.bornedries.be/event/fk-valentine-zaterdag/'),
('Bornedries',"F*ck Valentine",'2027-02-14 15:00','https://www.bornedries.be/event/fk-valentine-zondag/'),
('Club Eroxx','Nina & Friends','2027-01-07 11:30','https://eroxx.be/pages/events/1778'),
('Club Eroxx','After New Year Party · Friday Edition','2027-01-08 20:00','https://eroxx.be/pages/events/1711'),
('Club Eroxx','Hooker Games','2027-01-15 20:00','https://eroxx.be/pages/events/1788'),
('Be Privileged','Gold Rush · Caves Edition','2027-04-10 21:00','https://www.beprivileged.nl/events/'),
('Stiletto-Club','The Fetish Edition','2027-05-01 20:00','https://www.stiletto-club.nl/fetish-party/'),
('Striptopia','Striptopia','2027-01-30 19:00','https://www.melkweg.nl/nl/agenda/striptopia-30-01-2027/'),
('Landgoed De Zaar',"New Year's Eve at De Zaar",'2026-12-31 20:00','https://dezaar.nl/oudejaarsavond-2026'),
('Club Luxoria','New Years Party','2027-01-02 19:00','https://clubluxoria.nl/calendar/338'),
('Club Luxoria','GangBang','2027-01-07 20:27','https://clubluxoria.nl/calendar/339'),
('Club Luxoria','TGIF Party','2027-01-08 19:00','https://clubluxoria.nl/calendar/340'),
('Club Luxoria','BDSM & Fetish Party','2027-01-09 18:00','https://clubluxoria.nl/calendar/341'),
('Club Luxoria','Couples & Ladies Only','2027-01-10 14:00','https://clubluxoria.nl/calendar/342'),
('Club Luxoria','GangBang','2027-01-15 19:00','https://clubluxoria.nl/calendar/343'),
('Club Luxoria','Couples & Ladies Only','2027-01-16 19:00','https://clubluxoria.nl/calendar/344'),
('Club Luxoria','Men Only','2027-01-22 19:00','https://clubluxoria.nl/calendar/345'),
('Club Luxoria','Bi-Lovers Night','2027-01-23 19:00','https://clubluxoria.nl/calendar/346'),
('Club Luxoria','Fun4All','2027-01-24 14:00','https://clubluxoria.nl/calendar/347'),
('Club Luxoria','Fun4All','2027-01-29 19:00','https://clubluxoria.nl/calendar/348'),
('Pleasure2gether','Erotic party','2027-01-02 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Surprise party','2027-01-04 13:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Active orgy party','2027-01-06 18:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','New Year meet-up','2027-01-08 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','New Year meet-up','2027-01-09 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Surprise party','2027-01-11 13:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Kinky party','2027-01-13 19:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Erotic party','2027-01-15 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Erotic party','2027-01-16 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','BDSM afternoon','2027-01-17 15:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Surprise party','2027-01-18 13:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Temple of Obedience','2027-01-20 18:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Topscore party','2027-01-22 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Candle-light party','2027-01-23 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Orgy afternoon','2027-01-24 14:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Surprise party','2027-01-25 13:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Massage evening','2027-01-27 19:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Erotic party','2027-01-29 20:00','https://www.pleasure2gether.nl/kalender.php'),
('Pleasure2gether','Erotic party','2027-01-30 20:00','https://www.pleasure2gether.nl/kalender.php'),

('Kinky On The Beach','To the Maxxx','2027-03-13 20:00','https://www.kinkyonthebeach.eu/site/events/13032027-tothemaxx/'),
('Madame Homard','Eyes Wide Shut · Guilty Pleasures','2027-03-20 21:00','https://madamehomard.nl/event/eyes-wide-shut-guilty-pleasures/'),
('Stiletto-Club','The Fetish Edition','2026-12-31 20:00','https://www.stiletto-club.nl/fetish-party/'),
('Crazyland','Booming Sexy New Year','2027-01-09 21:00','https://crazyland.org/events/booming-sexy-new-year-09-01-2027/'),
('Crazyland','B.I.T.C.H. 25 Year Anniversary','2027-01-16 21:00','https://crazyland.org/events/b-i-t-c-h-16-01-2027/'),
('Caviar de la Nuit','Fascination','2027-01-23 20:00','https://www.caviardelanuit.com/events/fascination'),
('Caviar de la Nuit','Save the Date','2027-04-17 20:00','https://www.caviardelanuit.com/events/save-the-date-2'),
('Bornedries','Hoerenfuif','2026-12-25 19:00','https://www.bornedries.be/event/hoerenfuif-december/'),
('Bornedries','Newbie Night','2026-12-26 19:00','https://www.bornedries.be/event/newbie-night-december/'),
('Bornedries','Rewind','2026-12-27 15:00','https://www.bornedries.be/event/rewind-december-27/'),
('Bornedries','Happy End 2026','2026-12-31 18:00','https://www.bornedries.be/event/happy-end-2026/'),
('Club Eroxx','Nina & Friends','2026-12-24 11:30','https://eroxx.be/pages/events/1774'),
('Club Eroxx','Sultry Sunday','2026-12-27 14:00','https://eroxx.be/pages/events/1762'),
('Club Eroxx','Christmas Bal Masqué','2026-12-25 20:00','https://eroxx.be/pages/events/1764'),
('Club Eroxx','Bukkake party','2026-12-28 11:30','https://eroxx.be/pages/events/1768'),
('Club Eroxx','Christmas Bal Masqué','2026-12-26 19:00','https://eroxx.be/pages/events/1763'),
('Club Eroxx','NYE Winter Wonderland','2026-12-31 18:30','https://eroxx.be/pages/events/1709'),
('Club Eroxx','Masquerade Extreme Edition','2027-01-04 11:30','https://eroxx.be/pages/events/1771'),
('Club Eroxx','After New Year Party','2027-01-09 19:00','https://eroxx.be/pages/events/1710'),
('Club Eroxx','Masquerade Extreme Edition','2027-01-14 11:30','https://eroxx.be/pages/events/1772'),
('Club Eroxx','Retroxx Night','2027-01-16 19:00','https://eroxx.be/pages/events/1783'),
('Club Eroxx','Bukkake party','2027-01-21 11:30','https://eroxx.be/pages/events/1777'),
('Club Eroxx','Sultry Sunday','2027-01-24 14:00','https://eroxx.be/pages/events/1785'),
('Club Eroxx','Tequila Island Party','2027-01-29 20:00','https://eroxx.be/pages/events/1790'),
('Club Eroxx','Sultry Sunday','2027-01-10 14:00','https://eroxx.be/pages/events/1784'),
('Club Eroxx','T-Girl Party','2027-01-14 20:00','https://eroxx.be/pages/events/1782'),
('Club Eroxx','Hot Sunday','2027-01-17 14:00','https://eroxx.be/pages/events/1760'),
('Club Eroxx','Topless Party','2027-01-22 20:00','https://eroxx.be/pages/events/1789'),
('Club Eroxx','Horny Monday','2027-01-25 11:30','https://eroxx.be/pages/events/1780'),
('Club Eroxx','Nina Sixty & Sexy Birthday Party','2027-01-30 19:00','https://eroxx.be/pages/events/1741'),
('Club Eroxx','Hot Sunday','2027-01-03 14:00','https://eroxx.be/pages/events/1776'),
('Club Eroxx','Horny Monday','2027-01-11 11:30','https://eroxx.be/pages/events/1779'),
('Club Eroxx','Bukkake party','2027-01-18 11:30','https://eroxx.be/pages/events/1781'),
('Club Eroxx','White Party · Soirée Blanche','2027-01-23 19:00','https://eroxx.be/pages/events/1791'),
('Club Eroxx','Masquerade Extreme Edition','2027-01-28 11:30','https://eroxx.be/pages/events/1795'),
('Club Eroxx','Hot Sunday','2027-01-31 14:00','https://eroxx.be/pages/events/1786'),
('Club Eroxx','Fuck Me on Stage · Nurse Edition','2027-02-05 20:00','https://eroxx.be/pages/events/1794'),
('Club Eroxx','Garlic Party','2027-02-13 19:00','https://eroxx.be/pages/events/1787'),
]
eu=[('2026-12-25', 'Christmas Party', '19:00', 'christmasparty'), ('2026-12-26', 'SexySaturdayEvening', '19:00', 'sexysaturdayevening-2026-12-26-19-00'), ('2026-12-27', 'Hot Afternoon Chillax', '14:00', 'hot-afternoon-chillax-2026-12-27-14-00'), ('2026-12-31', 'New Year Party 2026-2027', '19:00', 'ny-party-2026-2027-zonder-menu'), ('2027-01-01', 'New Year\'s Seduction', '19:00', 'newyearsseduction-1'), ('2027-01-02', 'SexySaturdayEvening', '19:00', 'sexysaturdayevening-2027-01-02-19-00'), ('2027-01-03', 'Hot Afternoon Chillax', '14:00', 'hot-afternoon-chillax-2027-01-03-14-00'), ('2027-01-07', 'NaughtyThursday', '19:00', 'naughtythursday-2027-01-07-19-00'), ('2027-01-08', 'FlirtyFriday', '19:00', 'flirtyfriday-2027-01-08-19-00'), ('2027-01-09', 'SexySaturdayEvening', '19:00', 'sexysaturdayevening-2027-01-09-19-00'), ('2027-01-10', 'Hot Afternoon Chillax', '14:00', 'hot-afternoon-chillax-2027-01-10-14-00'), ('2027-01-14', 'NaughtyThursday', '19:00', 'naughtythursday-2027-01-14-19-00'), ('2027-01-15', 'Dark & Naked by Candlelight', '19:00', 'dark-naked-by-candlelight-14'), ('2027-01-16', 'SexySaturdayEvening', '19:00', 'sexysaturdayevening-2027-01-16-19-00'), ('2027-01-17', 'Hot Afternoon Chillax', '14:00', 'hot-afternoon-chillax-2027-01-17-14-00'), ('2027-01-21', 'NaughtyThursday', '19:00', 'naughtythursday-2027-01-21-19-00')]
for d,t,h,s in eu: E_.append(("Euphoria",t,f"{d} {h}","https://www.erosauna-euphoria.be/details-en-registratie/"+s))

q=lambda v:"null" if v is None else ("'"+str(v).replace("'","''")+"'")
out=["""-- Partyagenda + clubs, verzameld bij de bron (sites van clubs/organisatoren), 23 nov 2026.
-- Alleen feiten (naam, datum, plaats) in eigen woorden + link naar de organisator.
-- Coördinaten = centrum van de plaats (afgerond), voor 'afstand vanaf jou'.
-- Veilig opnieuw uit te voeren: vervangt eerder geïmporteerde rijen (source = 'bron').
begin;
alter table public.events add column if not exists lat double precision;
alter table public.events add column if not exists lng double precision;
alter table public.events add column if not exists source text;
alter table public.places add column if not exists lat double precision;
alter table public.places add column if not exists lng double precision;
alter table public.places add column if not exists source text;
alter table public.events add column if not exists description text;
alter table public.events add column if not exists spice_level smallint check (spice_level between 1 and 3);

delete from public.events where source = 'bron';
delete from public.places where source = 'bron';
"""]
out.append("insert into public.places (name, city, country, region, category, url, description, lat, lng, source) values")
out.append(",\n".join(f"({q(n)}, {q(c)}, {q(co)}, {q(r)}, {q(cat)}, {q(u)}, {q(d)}, {q(la)}, {q(ln)}, 'bron')" for n,c,co,r,cat,u,la,ln,d in P)+";\n")
# Spice level (akkoord eigenaar 29 nov 2026): 1 Flirty (geen playroom) · 2 Playful (playroom optioneel) · 3 Wild (play centraal)
SPICE_VENUE={"Club Paradise":3,"Fun4Two":3,"Club Eroxx":3,"Bornedries":3,"Big Little Secrets":3,
 "Euphoria":2,"Caviar de la Nuit":2,"Wasteland":2,"Crazyland":2,"Kinky On The Beach":2,"Sauna Javali":2,
 "Stiletto-Club":2,"Madame Homard":2,"Be Privileged":2,"XOTIQ":2,"Striptopia":1,
 "Ultimate Dream":3,"Sameplace":2,"Club Luxoria":3,"Landgoed De Zaar":3,"Pleasure2gether":3,"Club Amai":3,"Club Organza":2,"Club Showboat":2,"Fata Morgana":2}  # 7 dec: laatste 6 = inschatting; 21 dec: Sameplace 2, Club Luxoria 3, Landgoed De Zaar 3 = inschatting, ter controle
# Korte info per locatie (feiten van de eigen site, 29 nov 2026; leeg = onbekend)
INFO={
 "Fun4Two":"Couples & single ladies (some nights single men). Lingerie for her, boxers for him. All-inclusive.",
 "Euphoria":"Couples, single ladies, limited single men. Fully nude wellness, bring slippers & towel. 21+. From ~€90/couple.",
 "Kinky On The Beach":"Strict dress code: leather, latex, lak or rubber.",
 "Madame Homard":"Couples & single ladies only. Lingerie for her, smart shirt for him, no jeans/sneakers. Guideline 21–50.",
 "Be Privileged":"Members only (invitation via membership). Themed dress code per event. 21+.",
 "Caviar de la Nuit":"Members only: application-based community for couples.",
 "Club Paradise":"Swingers club for couples and singles, with sauna and play areas.",
 "Sauna Javali":"Wellness with sauna and hammam; audience differs per night.",
 "Club Eroxx":"Adults only (18+); audience differs per event.",
}
INFO_TITLE={"Kinky Jungle":"Couples & single ladies, 18–45. No single men. Black, red or jungle print outfits. All-in drinks & bites. From €145/couple."}
def spice(v,t):
    if t.startswith("Kinky Jungle"): return 2
    if v=="Euphoria" and t.startswith("Dark & Naked"): return 3
    if v=="Club Eroxx" and t.startswith("Topless Sunday"): return 2
    return SPICE_VENUE.get(v,2)  # onbekend: 2, melden ter controle
out.append("insert into public.events (title, starts_at, venue, city, country, region, category, url, lat, lng, source, spice_level, description) values")
rows=[]
for v,t,s,u in sorted(E_,key=lambda x:x[2]):
    n,c,co,r,cat,_,la,ln,_ = V[v]
    rows.append(f"({q(t)}, '{s}:00+01', {q(n)}, {q(c)}, {q(co)}, {q(r)}, {q(cat)}, {q(u)}, {q(la)}, {q(ln)}, 'bron', {spice(v,t)}, {q(INFO_TITLE.get(t.split(' IV')[0].split(' ')[0]+' '+t.split(' ')[1] if ' ' in t else t) or INFO.get(v))})")
out.append(",\n".join(rows)+";\n\ncommit;\n\nselect (select count(*) from public.places where source='bron') as plekken, (select count(*) from public.events where source='bron') as feesten, (select count(*) from public.events where source='bron' and spice_level is null) as zonder_spice;\n")
open('supabase/2026-12-21_agenda_bronnen.sql','w').write("\n".join(out))
print(len(P),"places",len(E_),"events")
