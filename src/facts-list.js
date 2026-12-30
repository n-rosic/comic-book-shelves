// Interesting facts about comics from the collection, each checked against its source. [comic id, fact, source, link]
// No endings and no twists: half of the collection is still unread. Add new ones at the end.
const W = 'https://en.wikipedia.org/wiki/';
const DKR = [`Wikipedia`, W + 'The_Dark_Knight_Returns'], SAGA = ['CBR', 'https://www.cbr.com/the-fascinating-behind-the-scenes-story-of-frank-millers-dark-knight-saga/'];
const MILLER = ['Inverse, interview with Frank Miller', 'https://www.inverse.com/entertainment/frank-miller-zack-snyder-interview'];
const JOKE = ['GradeSaver / Wikipedia', 'https://www.gradesaver.com/batman-the-killing-joke/wikipedia/introduction'];
const ARKHAM = ['Wikipedia', W + 'Arkham_Asylum:_A_Serious_House_on_Serious_Earth'];
const MAUS = ['Wikipedia', W + 'Maus'], SURFER = ['Wikipedia', W + 'Silver_Surfer'], LOGAN = ['Wikipedia', W + 'Wolverine_(character)'];
const SHARP = ['Mental Floss', 'https://www.mentalfloss.com/entertainment/comics/10-sharp-facts-about-marvels-wolverine'];
const DITKO = ['Lambiek Comiclopedia', 'https://www.lambiek.net/artists/d/ditko_steve.htm'], UNTOLD = ['Looper', 'https://looper.com/128148/the-untold-truth-of-steve-ditko/'];
const HELL = ['EBSCO', 'https://www.ebsco.com/research-starters/literature-and-writing/hell-being-melodrama-sixteen-parts'];
const DREAM = ['Wikipedia', W + 'The_Sandman_(comic_book)'], DREAMS = ['Mental Floss', 'https://www.mentalfloss.com/entertainment/tv/sandman-neil-gaiman-netflix-facts'];
const DREDD = ['Wikipedia', W + 'Judge_Dredd'], LAW = ['EBSCO', 'https://www.ebsco.com/research-starters/literature-and-writing/judge-dredd'];
const SNOW = ['Wikipedia', W + 'The_Eternaut'];

export const FACTS = [
  ['26079491', 'The series was first sold simply as "Batman: The Dark Knight". "The Dark Knight Returns" was only the name of issue one.', ...DKR],
  ['26079491', 'The dry, sarcastic Alfred is modelled on John Gielgud, who played the butler Hobson in the film "Arthur".', ...SAGA],
  ['26079491', 'DC invented a new format for it: card cover, square spine, glossy paper. An issue cost $2.95 when the normal Batman comic was 75 cents.', ...SAGA],
  ['26079491', 'The last issue came out about four months after the third. Editor Dick Giordano left over it, and Denny O\'Neil saw the book through.', ...SAGA],
  ['26079491', 'One of its models was a Dirty Harry film, "Sudden Impact" from 1983, also about an ageing man pulled back into the fight.', ...SAGA],
  ['26079491', 'The falling pearls in the scene with Bruce\'s parents, repeated in so many films since, come from this comic.', ...SAGA],
  ['26079491', 'The one-volume paperback, with a foreword by Alan Moore, sold so well that it helped start DC\'s whole line of collected books.', ...SAGA],
  ['26079491', 'An editor told Frank Miller that Batman may never fire a gun. So Miller gave him a rifle that shoots a grappling hook.', ...MILLER],
  ['26079491', 'Miller wrote it against the Adam West TV show. He wanted Batman to be as big as he seemed to him at the age of seven.', ...MILLER],
  ['26079491', 'The book began when Miller suddenly felt his own mortality.', 'DC', 'https://www.dc.com/blog/2026-02-20/how-the-dark-knight-returns-redefined-comics'],
  ['26079491', 'The idea for Carrie Kelley came up in a talk between Miller and John Byrne on an aeroplane to Ohio.', 'Bangor Daily News', 'https://www.bangordailynews.com/2016/02/23/living/frank-miller-on-his-dark-knight-returns-i-was-rooting-for-batman/'],
  ['16035860', 'It was the first of three follow-ups. "The Master Race" and "The Golden Child" came later.', ...DKR],
  ['22062570', 'Ronin was first meant to be a graphic novel for Marvel. DC won it by asking Miller what he would really like to do.', ...SAGA],
  ['22062570', 'It did not sell especially well, but it brought Miller to DC, and there he made The Dark Knight Returns.', ...SAGA],
  ['22062570', 'Miller had just discovered "Lone Wolf and Cub" and the work of Moebius, and put both of them into Ronin.', ...MILLER],
  ['29555134', 'The Spartans call themselves "we" and talk about each other in the third person. Miller wanted them to feel like a hive.', ...MILLER],
  ['29555134', 'The Persian Immortals wear Japanese samurai masks. Miller was open about taking liberties with history.', ...MILLER],
  ['31349721', 'Miller started Sin City sure that this was the one comic nobody could ever film.', ...MILLER],
  ['41392948', 'For Sin City, Miller had to learn to draw guns, cars and cloth, so that the trench coats billow and don\'t just hang.', ...MILLER],
  ['16065931', 'Miller planned Elektra as a femme fatale: half great love, half enemy, in one long and painful romance.', ...MILLER],

  ['13596719', 'Artist Brian Bolland took the Joker\'s grin from a silent film of 1928, "The Man Who Laughs".', ...JOKE],
  ['13596719', 'Bolland wanted muted November colours. He was upset when he saw the bright purples and pinks of the first edition.', ...JOKE],
  ['13596719', 'The original pages had vanished into private collections. For the 2008 edition DC had to win the black lines back from the coloured prints.', ...JOKE],
  ['13596719', 'Alan Moore doesn\'t rate it. He later said that it isn\'t a very good book.', ...JOKE],
  ['13596719', 'Moore wrote it mostly as a favour to Bolland, who wanted to draw a Joker story.', ...JOKE],
  ['13596719', 'Heath Ledger was given a copy to prepare for his Joker in "The Dark Knight".', ...JOKE],
  ['13596719', 'The Joker\'s past here is loosely based on a story from 1951, "The Man Behind the Red Hood!", by Batman\'s co-creator Bill Finger.', ...JOKE],
  ['13596719', 'In 2015 a Batgirl cover that pointed back to this book was withdrawn, at the request of its own artist, Rafael Albuquerque.', ...JOKE],
  ['125071256', 'Tim Burton, who directed the film, called The Killing Joke the first comic he ever loved. It was the first one he found easy to read.', ...JOKE],
  ['26109497', 'The subtitle "A Serious House on Serious Earth" is a line from the last verse of "Church Going", a poem by Philip Larkin.', ...ARKHAM],
  ['26109497', 'The first idea came from a short entry about the asylum in "Who\'s Who", a DC reference book of 1985.', 'EBSCO', 'https://www.ebsco.com/research-starters/literature-and-writing/batman-arkham-asylum-serious-house-serious-earth'],
  ['26109497', 'Grant Morrison would rather have had Brian Bolland as the artist, and said so, although Dave McKean\'s paintings made the book famous.', ...ARKHAM],
  ['26109497', 'Since the anniversary edition of 2004 it has been printed with Morrison\'s full script, which explains the hidden symbols.', ...ARKHAM],
  ['28294028', 'Morrison\'s very first Batman work was not this one but Arkham Asylum, from 1989.', ...ARKHAM],

  ['51761935', 'Spiegelman drew it with a fountain pen on ordinary writing paper and used correction fluid, so that it would feel like a diary.', ...MAUS],
  ['51761935', 'The pages are printed at the size they were drawn. Comics are usually drawn larger and shrunk.', ...MAUS],
  ['51761935', 'The first Maus had only three pages. It came out in 1972 in an underground comic called "Funny Aminals", spelled just like that.', ...MAUS],
  ['51761935', 'In that first version the cats towered over the mice. In the book Spiegelman made them the same size.', ...MAUS],
  ['51761935', 'The first chapter was a small booklet inside the second issue of the magazine Raw, in December 1980.', ...MAUS],
  ['51761935', 'The New York Times had it among fiction bestsellers. Spiegelman asked for a move to non-fiction, and got it.', ...MAUS],
  ['51761935', 'For the Polish edition of 2001 the journalist Piotr Bikont had to start his own publishing house. Protesters burned copies outside a newspaper office.', ...MAUS],
  ['51761935', 'In the Hebrew edition one policeman wears a fedora. His family threatened to sue, so Spiegelman changed the hat and added a note of protest.', ...MAUS],
  ['51761935', 'Russian shops took it off the shelves because of the swastika on the cover, after a law of 2014.', ...MAUS],
  ['51761935', 'When a school board in Tennessee removed it in 2022, it climbed to number one on Amazon.', ...MAUS],
  ['51761935', 'When he heard about his Pulitzer Prize, Spiegelman thought it was a hoax.', 'Penguin', 'https://www.penguin.co.uk/discover/articles/art-spiegelman-maus-career-comics-history-interview'],
  ['51761935', 'The Pulitzer board could not decide what kind of book it was, so it got a special award.', 'MIT Libraries', 'https://libraries.mit.edu/150books/2011/05/12/1986'],
  ['51761935', 'The short Maus of 1972 was reprinted three years later in an anthology published by, of all people, Marvel.', 'Lambiek Comiclopedia', 'https://www.lambiek.net/artists/s/spiegelman.htm'],
  ['51761935', 'In 1994 the whole of Maus also came out on CD-ROM.', 'Encyclopedia.com', 'https://encyclopedia.com/media/encyclopedias-almanacs-transcripts-and-maps/maus'],

  ['22370243', 'Why a surfboard? Jack Kirby was tired of drawing spaceships.', ...SURFER],
  ['22370243', 'Nobody had planned the Silver Surfer. Kirby simply put him into the pages of Fantastic Four 48, and Stan Lee met him there.', ...SURFER],
  ['22370243', 'The idea came from the kids in California who were just starting to surf. Kirby put a man from space on the board.', ...SURFER],
  ['22370243', 'Stan Lee was doubtful about the Silver Surfer at first. The noble look of his face won him over.', ...SURFER],
  ['23203140', 'Lee was so attached to the Surfer that he was sad when others wrote him. He would have liked to be the only one.', ...SURFER],
  ['49548057', 'Steve Englehart had to begin again when Marvel let the Surfer leave the Earth. His unused first issue came out later, in Marvel Fanfare 51.', ...SURFER],
  ['209948312', 'Stan Lee wrote this one for Moebius. It won the Eisner Award for the best limited series of 1989.', ...SURFER],
  ['60106745', 'Kirby had the Bible in mind when he made Galactus. The Silver Surfer was his fallen angel.', ...SURFER],
  ['31937354', 'Marvel sold a lot of comics in Canada, so editor Roy Thomas ordered a Canadian hero. That is how Wolverine began.', ...SHARP],
  ['31937354', 'Why do the claws slide in? John Romita wondered how a man with claws scratches his nose or ties his shoelaces.', ...LOGAN],
  ['31937354', 'Herb Trimpe was the first to draw Wolverine for print, but never wanted to be called his creator.', 'Wikipedia', W + 'Wolverine_(character)'],
  ['31937354', 'In a cartoon of 1982 this famous Canadian speaks with an Australian accent.', ...SHARP],
  ['31937354', 'In 2001 Marvel\'s editor-in-chief banned smoking, and Wolverine lost his cigars. They were even removed from some reprints.', ...SHARP],
  ['17563647', 'Until X-Men 98 the claws seemed to be part of his gloves.', ...SHARP],
  ['17563647', 'The long pointed ears of Wolverine\'s mask are a mistake. Gil Kane drew them wrong on a cover in 1975, and everybody liked them better.', ...SHARP],
  ['17563647', 'In the seventies Wolverine was allowed to have hairy arms only when he was out of costume.', ...SHARP],
  ['34536400', 'Wolverine nearly left the X-Men for good. The artist John Byrne, who grew up in Canada, kept him on the team.', ...SHARP],
  ['75444170', 'Hugh Jackman got the film role at the last minute. Dougray Scott had it, but "Mission: Impossible II" ran late.', ...SHARP],

  ['15778377', 'Jack Kirby drew the first Spider-Man pages. Stan Lee turned them down and gave the job to Steve Ditko.', 'IMDb', 'https://m.imdb.com/name/nm0228492'],
  ['15778377', 'Ditko noticed that Kirby\'s version was close to an older hero, The Fly, and even had a magic ring.', 'Comic Book Historians', 'https://comicbookhistorians.com/?p=672'],
  ['15778377', 'Spider-Man first appeared in the last issue of a magazine that was closing: Amazing Fantasy 15, August 1962.', ...DITKO],
  ['28384640', 'From issue 25 on, Ditko was credited for the plots too. He had asked for it, and still wasn\'t satisfied.', 'TV Tropes', 'https://www.tvtropes.org/pmwiki/pmwiki.php/Creator/SteveDitko'],
  ['33557313', 'Doctor Strange, first seen in Strange Tales 110, is usually said to have been Steve Ditko\'s own idea.', ...UNTOLD],
  ['40094195', 'The Iron Man we know is closer to Steve Ditko\'s redesign than to Jack Kirby\'s first armour.', ...UNTOLD],

  ['57613995', 'It grew out of a film that was never made: Jodorowsky and Moebius had met while preparing "Dune" in the seventies.', 'Wikipedia', W + 'The_Incal'],
  ['57613995', 'Jodorowsky says that it began with a dream of two pyramids, a white one and a black one, one inside the other.', 'The Hollywood Reporter', 'https://www.hollywoodreporter.com/heat-vision/alejandro-jodorowsky-reflects-on-the-incal-40-years-later'],
  ['57836509', 'In the "Dune" film behind The Incal, Salvador Dalí was to play the Emperor of the Universe, next to Orson Welles.', 'Los Angeles Review of Books', 'https://lareviewofbooks.org/article/a-change-of-path-alejandro-jodorowskys-the-incal'],
  ['62212094', 'This prequel was drawn by the Serbian artist Zoran Janjetov, in a style very close to Moebius.', 'TV Tropes', 'https://tvtropes.org/pmwiki/pmwiki.php/Comicbook/TheIncal'],

  ['20563668', 'Alan Moore first dismissed Jack the Ripper as a subject: too obvious and used up.', ...HELL],
  ['20563668', 'The last appendix, "Dance of the Gull Catchers", came out in 1998, nine years after the first chapter.', ...HELL],
  ['20563668', 'It was drawn in black and white. Years later Eddie Campbell coloured the whole book himself.', 'TV Tropes', 'https://www.tvtropes.org/pmwiki/pmwiki.php/ComicBook/FromHell'],
  ['20563668', 'The London of the film version is really Prague.', 'Looper', 'https://looper.com/1128269/from-hell-bts-facts-only-johnny-depp-jack-the-ripper-would-know'],
  ['59120228', 'Neil Gaiman had really wanted to write another DC character, the Phantom Stranger.', ...DREAMS],
  ['59120228', 'Dream\'s black clothes come from a print of a Japanese kimono, and from Gaiman\'s own wardrobe.', ...DREAM],
  ['59120228', 'Sam Kieth, the first artist, left after only five issues.', 'Portland State University', 'https://web.pdx.edu/~fosbej/art_341/jfosberg_p1/sandman.html'],
  ['59120228', 'DC first advertised it as a horror-edged fantasy set in its superhero universe.', ...DREAM],
  ['60787130', 'Dave McKean built many of the covers from real things: props, sculptures and paintings together.', 'CBR', 'https://www.cbr.com/things-you-didnt-know-about-neil-gaimans-sandman/'],
  ['60787162', 'The chapter "A Midsummer Night\'s Dream" won the World Fantasy Award of 1991 for short fiction. A comic among the short stories caused a row.', ...DREAMS],
  ['204289435', 'Readers say that Dream looks like Gaiman. He says that it is like slowly starting to look like your dog.', 'The Millions', 'https://themillions.com/2013/10/mr-sandman-bring-me-a-dream.html'],
  ['29927045', 'Gaiman and Dave McKean made Black Orchid together before The Sandman, and McKean then drew every Sandman cover.', 'GamesRadar', 'https://www.gamesradar.com/sandman-comic'],

  ['26863022', 'The look began with a film advert. John Wagner sent Carlos Ezquerra a picture from "Death Race 2000" and wrote: something like this.', 'Gizmodo', 'https://gizmodo.com/everything-you-need-to-know-about-judge-dredd-5944893'],
  ['26863022', 'His name comes from a rejected horror story, "Judge Dread". Only one letter was changed.', ...LAW],
  ['27281725', 'Dredd gets older in real time. When a year passes for the reader, a year passes for him.', ...DREDD],
  ['17341538', 'He missed the first issue of the magazine 2000 AD and appeared in the second, on 5 March 1977.', ...DREDD],
  ['61937388', 'Carlos Ezquerra was so angry about losing the first story to another artist that he left 2000 AD.', ...LAW],
  ['36069287', 'While Wagner was busy elsewhere, younger writers took over Dredd, among them Garth Ennis, Mark Millar and Grant Morrison.', ...DREDD],
  ['104161525', 'Clint Eastwood\'s Dirty Harry was one of the models for Dredd.', ...LAW],

  ['42813773', 'It started on 4 September 1957 as a weekly serial in the Argentine magazine Hora Cero.', ...SNOW],
  ['42813773', 'It opens in an ordinary house in Vicente López, just outside Buenos Aires, where friends are playing cards.', 'Time Out', 'https://timeout.com/buenos-aires/el-eternauta-series-premiere-netflix-ricardo-darin-classic-argentine-comic'],
  ['42813773', 'The publisher went bankrupt, and Oesterheld sold the rights to his most famous comic to pay the debts.', 'Wikipedia', W + 'El_Eternauta:_segunda_parte'],
  ['42813773', 'For the sequel Oesterheld wrote in hiding, and the scripts were read over the telephone to the artist, who was in exile in Europe.', 'elDiario.es', 'https://www.eldiario.es/1_bb6a7d'],
  ['42813773', 'Oesterheld himself was "disappeared" by the dictatorship in Argentina, twenty years after his comic had shown such times.', 'NBC News', 'https://www.nbcnews.com/news/latino/eternaut-creator-abduction-killing-argentina-abuses-rcna208352'],
  ['240632263', 'Its makers, Oesterheld and Breccia, also began a new version of The Eternaut in 1969. It was never finished.', ...SNOW],
];
