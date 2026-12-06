// gen-words.mjs — builds game/src/words-data.js for LAST LETTER — Word Chain Showdown.
//
// Three hand-composed word lists live below: PLAIN_WORDS (general vocabulary, used
// exactly as written), VERBS (regular verbs only, expanded to -s / -ed / -ing forms)
// and NOUNS (regular countable nouns, expanded with their plural). A "*" after a verb
// means its final consonant doubles before -ed / -ing (stop -> stopped / stopping).
// The generator dedupes everything, keeps words of 3-10 lowercase letters, sorts, and
// writes the result as one compact comma-joined string the game splits at load.
// v3: EXTRA_WORDS tops up the thin pools with 29 common words players actually
// try (yacht, kitten, kayak, quill, verb, villa …) — coverage first, trap intact.
//
// Run: node tools/gen-words.mjs   (writes game/src/words-data.js)

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VOWELS = 'aeiou';

/** Regular plural / third-person -s form of a word. */
function sForm(word) {
  if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + 'ies';
  if (/(s|x|z|ch|sh)$/.test(word)) return word + 'es';
  return word + 's';
}

/** Regular past tense of a verb root; `dbl` doubles the final consonant first. */
function pastForm(word, dbl) {
  if (word.endsWith('e')) return word + 'd';
  if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + 'ied';
  if (dbl) return word + word.slice(-1) + 'ed';
  return word + 'ed';
}

/** Regular -ing form of a verb root; `dbl` doubles the final consonant first. */
function ingForm(word, dbl) {
  if (word.endsWith('ie')) return word.slice(0, -2) + 'ying';
  if (word.endsWith('e') && !word.endsWith('ee')) return word.slice(0, -1) + 'ing';
  if (dbl) return word + word.slice(-1) + 'ing';
  return word + 'ing';
}

// ---- general vocabulary, used exactly as written (all parts of speech) ----
const PLAIN_WORDS = `
abandon absorb accept access accuse achieve acquire act add address adjust admire admit adopt advance advise
affect afford agree aim alarm allow announce annoy answer appear appeal apply appoint approach approve argue
arise arrange arrest arrive ask assemble assign assist assume assure attach attack attempt attend attract
audience avoid awake award bake balance ban bandage bang banish baptize bark barter base bash bask bat bath
battle bawl beam bear beat beautify become bed beg behave behold believe belong below belt bend benefit
beside bestow bet betray bid bind bite blame blank blast blaze bleed blend bless blind blink block blood
blossom blow blunder blur blush board boast boil bolt bomb bond book boost border borrow boss bounce bound
bow box brake branch breach break breast breath breathe breed breeze bribe bridge brighten bring brisk
broadcast broaden browse bruise brush bubble buck budget build bulk bump burn burst bury bus button buy buzz
cage calculate call calm camp campaign cancel care career carry carve case cash cast catalog catch cause
cease celebrate challenge chance change channel chant charge charm chart chase chat cheat check cheer chew
chill chip choke choose chop chuckle circle cite claim clap clarify clash clasp class classify clean clear
cleave click climb clinch clip cloak clock clog close clothe cloud club clump coach coast code coil coin
collect color comb combine come comfort command comment commerce commit compare compel compete compile
complain complete compose compound comprise compute concede conceive concern conclude condemn conduct
confess confide confirm conflict confuse congratulate connect conquer consent conserve consider consist
consult consume contact contain contend content contest continue contract contrast contribute control
convert convey convince cook cool cooperate cope copy correct correspond cost couch cough count couple
course cover crack crackle cradle craft cram crash crave crawl craze create credit creep crew crib crime
crisp criticize crop cross crouch crowd crown cruise crumble crunch crush cry cue culture cure curl curse
curve cushion custom cut cycle damage damp dance dare darken dart dash date dawn daze dazzle deal debate
debris decay decide declare decorate decrease dedicate deem deepen defeat defect defend defer define defy
delay delete delight deliver demand demise demolish demonstrate deny depart depend depict deploy deposit
depress derive descend describe desert deserve design desire despair destroy detach detail detect deter
determine develop devise devote devour diagram dial die differ dig digest dim dine dip direct dirty
disable disagree disappear disappoint approve disapprove disarm discard discipline disclose discount
discover discuss disguise disgust dismiss dismount display dispute disregard dissolve distance distill
distinguish distribute disturb ditch dive diverge divide divorce document dodge dog doll domain donate doom
door dose dot double doubt douse down download doze draft drag drain drama draw dread dream dress drift
drill drink drip drive droll droop drop drown drum dry duck duel dull dump during dust dwell dwindle dye
each earn ease eat echo edge edit educate eject elaborate elbow elect element elevate eliminate email embark
embarrass embrace emerge emit emphasize employ empty enable enact enclose encounter encourage end endure
enforce engage enhance enjoy enlarge enlighten enrich enroll ensure enter entertain entice entitle entrance
entrust envelope envy episode equal equip erase erect err erupt escape escort essay establish esteem estimate
etch ethics evacuate evaluate evaporate evict evidence evoke evolve exact exaggerate examine exceed excel
except exchange excite excuse execute exempt exercise exhaust exhibit exile exist exit expand expect expel
expense experience experiment expire explain explode explore export expose express extend extinguish
extinguish eye fabricate face facilitate fact fade fail faint fair faith fake fall falter fame familiar
fancy fare farm fascinate fashion fasten fate father fatigue fault favor fear feast feather feature feed
feel fellow fence fend ferry fetch feud fever fiber fiction field fierce fight figure file fill film filter
final finance find fine finger finish fire firm fish fist fit fix flag flame flash flat flavor flee flesh
flex flick flight fling flip float flock flood floor flour flow fluent fly foam focus fog foil fold follow
fondle food fool foot forbid force forecast forego foreman foresee forest forge forget forgive fork form
formal format former forth fortify fortune forward foster foul found frame free freeze frequent freshen
fret friction friend frighten fringe frog front frost frown froze fuel fulfill full fumble fund funnel fur
furnish further fuss gain galaxy gamble game gap gape garden garment gasp gather gauge gaze gear gem gender
general generate gesture get ghost giant gift giggle gild gird give glance glare glass gleam glean glide
glimpse glint gloat globe glory gloss glove glow glue gnaw goad goal govern grab grace grade gradually
graft grain grant grape grasp grass grateful grave graze grease great greed greet grey grid grief grill grin
grip grit groan grocer groom gross ground group grove grow growl grub grudge grunt guarantee guard guess
guide guilt guitar gulp gum gun gush gust guy habit hack hail hair half hall halt hammer hamper hand handle
hang happen harbor harden harm harness harvest haste hatch hate haul haunt have hazard head heal health hear
heart heat heave hedge heed heel height help hem hence herald herd hesitate hide high highlight hike hill
hint hip hire hiss hit hitch hoard hoarse hobby hoist hold hole hollow home hone honor hook hope horn
horrify horse hose host hotel hound house hover howl huddle hug huge hull hum humble humor hunt hurdle hurl
hurry hurt husband hush hut hymn ice icon identify idle idolize ignite ignore ill illustrate image imitate
immediate immerse immigrate impair impart impede impose impress imprint improve impulse inaugurate inch
incline include increase indeed index indicate indict indoor induce indulge infant infect infer inflate
inflict influence inform infringe inhale inherit initial inject injure ink inquire insert insist inspect
inspire install instance instruct insulate insult insure integrate intend intense interact interest
interfere intern interrupt interval intervene interview intimidate introduce invade invent invest invite
involve iron island isolate issue itch item ivory jacket jag jail jam jar jaw jazz jean jealous jelly jerk
jest jet jewel job join joke jolt journal journey joy judge juggle juice jump jungle junior junk jury just
justify keen keep kick kid kill kind kiss kite knee kneel knew knife knock knot know label labor lace lack
ladder lag lake lamb lamp land landscape lane language lap lapse large lark laser lash last latch late laugh
launch laundry lava lavish law lawn lawsuit layer lazy lead leaf leak lean leap learn lease leash least
leave lecture ledge leech leek leer left leg legal legend legislate leisure lemon lend length lens lent
leopard lesson let level lever liability liar liberal liberty library license lick lid lie life lift light
like limb limit limp line linger link lion lip liquid list listen litmus live load loaf loan lobby local
locate lock lodge log logic lonely long look loom loop loose loot lord lose loss lot loud lounge love low
lower loyal luck luggage lumber lump lunar lunch lunge lung lure lurk lush lust luxury machine mad magic
magnet maid mail main maintain major make male mall manage mandate manner manual manufacture many map marble
march margin mark market marriage marry mask mass master match mate material math matter mature maximum
maybe mayor maze meal mean measure meat mechanic medal media medical medium meet member memoir menace mend
mental mention mentor menu merchant mercy mere merge merit merry mesh message metal meter method middle
might mild mile milk mill mind mine minimum minor mint minus miracle mirror miss mistake mist misty mix moan
mobile mock mode model modest modify moist mold mole moment money monitor monkey monster month mood moon
moor moose mop moral more morning mosquito most moth mother motion motor mount mourn mouse mouth move movie
much mud muffle mug mule multiply mumble murmur muscle museum mushroom music must mute mutter myself nail
name nap narrate narrow nasty nation native natural nature near neat neck need needle negative neglect
negotiate neighbor neither nerve nest net network neutral never new news next nibble nice niche niece night
noble nod noise nominate none nonsense noodle noon nor norm normal north nose notable note nothing notice
notion novel now nuclear nude nuisance null number nurse nurture nut oak obey object oblige observe obtain
obvious occur ocean odd off offer often oil old olive olympic omit once one onion online only onset open
opera operate opinion opponent opportunity oppose optic option orange orbit orchard order ordinary organ
orient origin ornament other otter ought ounce out outcome outer outfit outline output outside oval oven
over own owner oxygen oyster pace pack package pad paddle page paid pain paint pair palace pale palm pan
panel panic panorama panther paper parade parcel pardon parent park part participate partner party pass
passage passenger passion past patch path patience patient patrol pattern pause pave paw pay peace peak
peanut pear peasant peek peel peep peer peg pen pencil penetrate pension people pepper perceive perfect
perform perfume perhaps period permanent permit person persuade perturb peruse pest pet petition phase
phenomenon philosophy phone photo phrase physical piano pick picnic picture piece pig pigeon pile pill
pilot pin pinch pine pink pioneer pipe pirate pit pitch pity pivot pizza place plain plan plane planet
plant plaster plastic plate platform play plead please pleasure pledge plenty plot plow ploy plug plumb
plump plunge plural plus pocket poem poet point poise poison polar pole police polish polite poll pond
ponder pool poor pop pope popular pork port portion portrait pose position possess postpone pot potato
potential pottery pound pour powder power practice praise prance prank prattle pray preach precede precise
predict prefer premise premium preoccupy prepare presence present preserve president press pressure pretend
pretty prevent previous price pride priest primary prime prince print prior prison privacy prize probable
probe problem proceed process produce profession professor profile profit program progress prohibit project
promise promote prompt proof proper propose prosper protect protest proud prove provide provoke prune pry
psychology public publish pudding puddle puff pull pulp pulse pump punch punish pupil pure purge purity
purple purpose pursue push put puzzle pyramid quack quail quaint quake qualify quality quantity quarrel
quarter queen quench query quest question queue quick quiet quilt quit quite quota quote rabbit raccoon
race rack radio radius rage raid rail rain raise rake rally ram ranch random range rank rant rape rapid rare
rash rasp rate rather ratio rattle ravage raven raw ray reach react read ready realm reap rear reason rebel
recall receive recent recess recipe recite reckon recognize recommend record recover redeem reduce refer
reflect reform refresh refuse regain regard region register regret regular regulate reinforce reject relate
relax release relevant relief religion rely remain remark remedy remember remind remit remote remove render
renew rent repair repeat repel repent replace reply report represent reproduce reproach republic request
require rescue research resemble reserve reset reside resist resolve resort respect respond rest restore
restrict result resume retain retire return reveal revenue reverse review revise revive revolt reward
rhetoric rhyme rhythm rib ribbon rice rich rid ride ridge rifle right rigid rigor rim ring rinse riot ripe
ripple rise risk ritual rival river rivet roach road roam roar roast rob robe robust rock rocket rod role
roll romantic roof rookie room root rope rose rosy rot rotate rotten rough round route row royal rub rude
rug rule rumble rumor run rung rural rush rust ruthless rye sack sacred sad saddle safe saga sail saint salad
salary sale salon salt salute same sample sanction sand sane sang sap sash sat satisfaction satisfy saturate
sauce sauna save savor saw say scale scan scar scare scatter scene schedule scheme scholar school science
scissors scoff scold scoop scope scorch score scorn scout scowl scramble scrap scrape scratch scream screen
screw scribble scrub sculpt sea seal search season seat second secret section sector secure see seed seek
seem seep seethe segment seize select self sell semester semi senate send senior sense sentence separate
sequence series serious serve session set settle several severe sew shade shaft shake shallow shame shampoo
shape share shark sharp shatter shave shear shed sheep sheet shelf shell shelter shift shine ship shiver
shock shoe shoot shop shore short shout shove show shower shred shrewd shriek shrill shrimp shrine shrink
shroud shrub shrug shuffle shun shut shy sick side sigh sight sign signal silence silk sill silly silver
similar simmer simple sin since sing single sink sip sir sister sit site situation six size skate sketch ski
skill skim skin skip skirt skull sky slack slam slant slap slash slate slave slay sled sleep slender slice
slick slide slight slim sling slip slit slogan slope slot slow slug slum slump slur slush sly smack small
smart smash smear smell smile smoke smooth smother snack snail snake snap snare snarl snatch sneak sneer
sneeze snicker sniff snipe snitch snoop snooze snore snorkel snort snout snow snug soak soap soar sob soccer
social sock soda sofa soft soil solar soldier solid solve some song soon soot soothe sorrow sort soul sound
soup sour source south space spare spark speak special speed spell spend sphere spice spider spill spin
spine spiral spirit spit spite splash splendid split spoil spoke sponsor spoon sport spot spouse spout
sprain sprawl spray spread spring sprint sprout spruce spry spy squad squall square squash squat squeak
squeal squeeze squelch squib squid squint squirm squirt stab stable stack stadium staff stage stagger stain
stair stake stale stalk stall stamp stand staple star stare start state station statue status stay steady
steak steal steam steel steep steer stem step stereo stern stew stick stiff still sting stink stint stir
stitch stock stomach stone stool stoop stop store storm story stove straight strain strand strap straw
stray streak stream street stress stretch strew stride strike string strip strive stroke stroll strong
structure struggle stub student studio study stuff stumble stump stun stunt stupid style subject submit
subscribe substance substitute subtle suburb succeed such suck sudden suffer sugar suggest suit suite sulfur
sum summary summer summit sun super supper supple supply support suppose supreme sure surface surge surplus
surprise surrender surround survey survive suspect sustain swagger swallow swamp swap swarm sway swear sweat
sweep sweet swell swept swift swim swing swipe swirl switch swollen swoop sword syllable symbol symptom
syndrome system table tackle tag tail take tale talent talk tall tame tan tang tango tank tap tape target
tarnish tarry task taste tattoo taunt tavern tax teach teak teal team tear tease technical tee teem teen
tell temper temple tempt ten tenant tend tense tension tent term terrible territory terror test text than
thank thaw theater theft theme then theory therapy there thick thief thigh thin thing think third thirst
thorn thorough thought thousand thrash thread threat three thrill thrive throat throne throng throughput
throw thrust thumb thump thunder thus ticket tide tidy tie tier tiger tight tile till tilt timber time timid
tin tint tiny tip tire tissue title toast tobacco today toddle toe together toil toilet token told tomato
tomb tomorrow ton tone tongue tonight too tool tooth top topic torch tornado torrent toss total touch tough
tour tout tow towel tower town toxic toy trace track trade tradition tragic trail train trait transfer
transform translate transmit transparent transport trap trash travel tray tread treasure treat treaty tree
trek tremble trench trend trial tribe trick trigger trim trio trip triumph troop trot trouble trousers trout
troy truce true truly trumpet trunk trust truth try tub tube tuck Tuesday tuition tumble tumor tune tunnel
turkey turn tutor tweak tweed twelve twenty twice twig twin twine twinkle twirl twist two type typical
ugly ulcer ultimate umbrella unable unaware unbearable unbelief unbelieve uncertain uncle under undo unfair
unfold unfortunate unhappy uniform unique unit unite universe unknown unleash unless unlike unlikely until
unusual unveil unwind update upgrade uphold upon upper upset urban urge usage use usual utensil utter vacant
vacation vacuum vague vain valid valley valuable value valve van vanish vapor variety various vary vast
vault vehicle veil vein velvet vendor vent venture venue verdict verify verse version very vessel veteran
veto via viable vibrate vicious victory video view village vine vintage vinyl violin virtual virtue virus
visa visible vision visit visual vital vivid vocal voice volcano volume volunteer vomit vote voyage wage
wager wagon waist wait wake walk wall wallet wander want ward ware warm warn warp warrant wash wasp waste
watch water wave waver wax way wealth weapon wear weave web wed wedge weed week weep weigh weird welcome
weld well west wet whale what wheat wheel when where whether which while whine whip whirl whisk whisper
whistle white who whole whom whose why wide widow width wife wild will win wind window wine wing wink winner
winter wipe wire wisdom wise wish with withdraw witness wobble wolf woman wonder wood wool word work world
worm worn worry worship worth would wound wrap wrath wreck wreath wreckage wrist write wrong yard yarn yawn
year yearn yeast yell yellow yelp yes yet yield yoga yoke yolk you young youth zeal zebra zero zest zigzag
zinc zip zone zoo zoom
`;

// ---- regular verbs only (irregular past tenses deliberately excluded) ----
// A trailing * doubles the final consonant before -ed / -ing.
const VERBS = `
accept add address afford agree announce answer appear apply argue arrange arrest arrive ask attach attack
attempt attend avoid bake balance bandage bark base bask bath battle beam believe belong bend bless blink
block blossom blunder blush board boast boil bolt bomb book boost border borrow bounce bow brake branch
breathe brush bubble budget bump burn bury calculate call calm camp cancel carry carve cash cause challenge
change charge chase cheat check cheer chew chill choke claim clarify clash classify clean clear climb cloak
clog close clothe cloud coach coast coil collect color comb command comment commit* compare compel* compete
compile complain complete compose confuse connect consider consist consult contact contain continue convert
cook cool copy correct cough count cover crack cradle crash crave crawl create credit cross crouch crowd
crown cruise crumble crunch crush cry cue cure curl curse curve cushion cycle damage dance dare darken dart
dash decide declare decorate decrease dedicate deem defeat defend define delay delete delight deliver demand
demonstrate deny depend depict deposit derive descend describe deserve design desire destroy detach detect
determine develop devise devote devour dial differ digest dine dip* direct dirty disagree disappear
disappoint discover discuss disguise disgust dismiss display dissolve distribute disturb ditch dive divide
divorce document dodge doll donate dose double doubt download doze draft drain dread dress drift drill
drip* droop drown drum* dry duck duel dump dust dwell dye earn ease echo edge edit educate eject elect
eliminate embark embrace emerge emit* employ empty enable enclose encounter encourage end endure enforce
engage enhance enjoy enlarge enrich enroll ensure enter entertain entice entitle entrust envy equal equip*
erase erupt escape escort establish estimate evacuate evaluate evict evoke evolve examine exceed exchange
excite excuse execute exempt exercise exhaust exhibit exile exist exit expand expect expel* explain explode
explore export expose express extend eye face fade fail faint fake falter fancy fare farm fascinate fashion
fasten fatigue fault favor fear feast feature fence ferry fetch feud file fill film filter finance finish
fire fish fix flag* flame flash flavor flex flick flip* float flock flood floor flow foam focus fog* foil
fold follow fool force forge form frame free freshen fret* frighten fringe front frost frown fuel fulfill
fumble furnish fuss gain gamble gape garden gasp gather gaze gesture giggle glance glare gleam glide glimpse
glint gloat gloss glow glue gnaw govern grab* grace grade graft grant grasp grate graze grease greet grill
grin* grip* groan groom gross group growl grub* grudge grunt guarantee guard guess guide gulp gush gust hack
hail halt hammer hamper hand handle happen harbor harden harm harness harvest haste hatch hate haul haunt
hazard head heal heap heat heave hedge heed help hesitate highlight hike hint hire hiss hitch hoard hoist
hollow home hone honor hook hope horrify hose host hound house hover howl huddle hum* hunt hurdle hurry hush
ice identify idle ignite ignore illustrate image imitate immerse impair impart impede impose impress improve
incline include increase index indicate induce indulge infect infer* inflate inflict influence inform inhale
inherit inject injure inquire insert insist inspect inspire install instruct insult insure intend interact
interest interfere interrupt introduce invade invent invest invite involve iron isolate issue itch jacket
jail jam* jar* jeer jerk jest jog* join joke jolt journal journey judge juggle juice jump justify kick kid*
kill kiss kite knock label labor lace lack ladder lag* lament lamp land landscape lapse lash last latch laugh
launch layer leak lean leap learn lease leash lecture leer legislate lengthen lessen level levy liberate
license lick lift like limit limp line linger link list listen live load loaf loan locate lock lodge log*
long look loom loop loosen loot lounge love lower lumber lump lunch lunge lure lurk machine mail maintain
manage mandate manifest manipulate manufacture map* marble march margin mark market marry mask mass master
match mate matter mature maximize measure mediate meditate melt memorize menace mend mention mentor merge
merit mess migrate milk mill mince mind mine mingle minimize mint mirror miss mix moan mob* mock model
modify moisten mold monitor moor mop* mortgage motivate mount mourn mouse mouth move mow muddle muffle mug*
multiply mumble murder murmur muse mushroom mute mutter muzzle nag* nail name nap* narrate narrow navigate
near need needle neglect negotiate neigh nerve nest nestle net* network neutralize nibble nick nickname nod*
nominate normalize note notice notify nourish nudge nullify numb nurse nurture nuzzle obey object oblige
observe obtain occupy occur* offend offer officiate oil omit* ooze open operate oppose oppress opt optimize
option orbit orchestrate ordain order organize orient originate ornament orphan oust outfit* outlast outlaw
outline outlive outrage outweigh overflow overlap* overlook oversee overstate overturn overwhelm owe own
oxidize pace pack package pad* paddle page pain paint pair pamper pan* panel pant paper parade parcel pardon
pare park parley parody parrot parse part participate partner party pass paste pasture pat* patch patent
patrol* patronize pattern pause pave paw pawn peak peck pedal peek peel peep peer peg* pelt pen* penalize
pencil penetrate pension people pepper perceive perch perfect perforate perform perfume perish perk permeate
permit* perplex persevere persist personalize persuade pertain perturb peruse pester petition phase phone
photograph phrase pick picture pierce pile pillage pillow pilot pin* pinch pine pinpoint pioneer pipe pirate
pit* pitch pity place plague plan* plane plant plaster plate plateau platform play plead please pledge
plod* plot* plow ploy pluck plug* plumb plume plump plunder plunge pluralize ply poach pocket point poise
poison poke polarize pole police polish pollute ponder pool pop* popularize populate pore port portion
portray pose position possess post postpone postulate posture pot* pouch pounce pound pour pout powder power
practice praise prance prank prattle pray preach precede precipitate preclude predict prefer* prefix prejudge
preoccupy prepare prescribe present preserve preside press presume presuppose pretend prevail prevent preview
prey price prick pride prime print prioritize prise privatize prize probe proceed process proclaim procure
prod* produce profess profile profit program* progress prohibit project prolong promise promote prompt
pronounce proof propagate propel* prophesy propose prosecute prosper protect protest protract prove provide
provoke prowl prune pry publicize publish pucker puddle puff pull pulp pulse pump punch puncture punish
purchase purge purify purloin purpose purr pursue push putter puzzle quack quaff quail quake qualify quench
query quest question queue quicken quiet quilt quiz* quote race rack radiate rage raid rail rain raise rake
rally ram* ramble ranch randomize range rank ransom rant rap* rarefy rate ratify rattle ravage rave raze
reach react ready reaffirm realign realize reap reappear rear rearm rearrange reason reassemble reassess
reassure rebate rebel* reboot rebound rebuff rebuke rebut* recall recant recapture recede receive recess
recharge reciprocate recite reckon reclaim recline recognize recoil recollect recommend reconcile reconsider
reconstruct record recount recoup recover recruit recur* recycle redact redeem redefine redirect rediscover
redistribute reduce reeducate reel reenter refer* refill refine reflect refocus reform refrain refresh
refrigerate refuel refund refuse refute regain regard regenerate register regress regret* regroup regularize
regulate rehabilitate rehearse reign reimburse reinforce reiterate reject rejoice rejoin rejuvenate rekindle
relapse relate relax relay release relegate relent relieve relinquish relish relocate rely remain remark
remedy remember remind remit* remove rename render rendezvous renew renounce renovate rent reopen reorder
reorganize repair repaint repeal repeat repel* repent replace replay replenish replicate reply report repose
represent repress reprimand reprint reproach reproduce reprove republish repudiate repulse request require
rescue research resemble resent reserve resettle reshape reside resign resist resize resolve resonate resort
respect respond rest restart restate restock restore restrain restrict restructure restyle result resume
resurface resurrect resuscitate retain retaliate retch retire retort retrace retract retrain retreat
retrieve retry return reunite reuse revamp reveal revel revenge reverberate reverence reverse revert review
revise revive revoke revolt revolve reward rewire reword rework rhyme rib* riddle ridge ridicule rifle right
righten rile rim* rinse riot rip* ripen ripple risk rival rivet roam roar roast rob* robe rock rocket roil
roll romp roof rook room roost root rope rot* rotate roughen round rouse rout route rove row rub* ruffle ruin
rule rumble rummage rumor rupture rush rust rustle rut* sabotage sack sacrifice sadden saddle safeguard sag*
sail salvage salivate salt salute sample sanction sand sanitize sap* sashay satiate satisfy saturate saunter
save savor saw say scale scalp scan* scar* scare scatter scavenge scent schedule scheme school scoff scold
scoop scoot scope scorch score scorn scout scowl scramble scrap* scrape scratch scrawl scream screen screw
scribble script scrub* scrutinize sculpt scurry scuttle seal seam search season seat secede seclude second
secrete section secure sedate seduce seed seem seep seethe segment segregate seize select sell send sense
sentence separate sequence serve service set settle sever sew shackle shade shadow shake shampoo shape share
sharpen shatter shave shed sheen sheer sheet shell shelter shift shimmer shine shingle ship* shiver shock
shoot shop* shore short shorten shout shove shovel show shower shriek shrill shroud shrug* shudder shuffle
shun* shutter shy sicken side sideline siege sift sigh sight sign signal signify silence silk silt silver
simmer simplify simulate sin* singe sip* sire sizzle skate sketch skew skewer ski skid* skill skim* skin*
skip* skirt skulk slack slacken slam* slant slap* slash slate slaughter slave sled* sleet sleeve slice slick
slight slim* slime slip* slog* slope slosh slot* slouch slough slow slug* sluice slumber slump slur* slush
smack smash smear smell smelt smile smirk smoke smooth smother smudge smuggle snack snag* snail snake snap*
snare snarl snatch sneak sneer sneeze snicker sniff snip* snipe snitch snoop snooze snore snorkel snort snow
snub* snuff snug snuggle soak soap soar sob* socialize sock sod soften soil sojourn solace solder sole solicit
solidify solo solve soothe sorrow sort sound soup sour source sow space spade span* spare spark sparkle spasm
spawn spear specialize specify speck speckle spell spice spill spin spiral spirit splash splatter splice
splint splinter spoil sponsor spoof spook spool spoon sport spot* spouse spout sprain sprawl spray sprinkle
sprint sprout spruce spy squabble squall squander square squash squat* squeak squeal squeeze squelch squib
squint squirm squirt stab* stabilize stack staff stage stagger stain stake stale stalk stall stammer stamp
staple star* stare start startle stash state station stay steady steam steel steep steer stem* step* sterilize
stew stiff stiffen still stimulate stint stipulate stir* stitch stock stomach stone stool stoop stop* store
storm stow straddle straighten strain strand strap* stray streak stream strengthen stress stretch stride
strife strip* stroke stroll structure struggle stub* study stuff stumble stump stun* stunt stupefy style
stylize subdue subject sublet sublime submerge submit* subordinate subscribe subside subsidize subsist
substantiate substitute subsume subtract subvert succeed succor succumb suck suction sue suffer suffice
suffix suffocate suffuse sugar suggest suit sulk sully sum* summarize summon sun* superimpose superintend
supersede supervise supplant supplement supply support suppose suppress surge surmise surmount surpass
surrender surround survey survive suspect suspend sustain swagger swallow swamp swap* swarm sway sweat
sweeten swerve swindle swipe swirl switch swivel swoop symbolize sympathize synchronize syndicate synthesize
systemize table taboo tabulate tackle tag* tail tailor taint talk tally tame tamper tan* tang tangle
tango tank tantalize tap* tape taper target tarnish tarry task taste tattoo taunt tax tease tee teem
teeter telegraph telephone telescope televise temper tempt tend tender tense tent term terminate terrace
terrify terrorize test tether text thank thaw theorize thicken thin* thirst thrash thread threaten thresh
thrill thrive throttle thrust thud* thumb thump thunder thwart tick ticket tickle tide tidy tie tier tighten
tile till tilt timber time tin* tinge tingle tinker tint tip* tire title toast toddle toe toggle toil toilet
tolerate toll tone tongue tool tooth top* topple torch torment toss tot* total tote touch toughen tour tout
tow towel tower toy trace track trade trail train tramp trample trance transact transcend transcribe
transfer* transform transfuse transgress transit translate transmit* transpire transplant transport transpose
trap* trash travel traverse tread treasure treat trek* tremble trench trend trespass trial triangle trick
trickle trigger trim* trip* triumph trivialize troop trot* trouble trounce truce truck trudge trumpet
truncate trunk truss trust try tub tube tuck tug* tumble tune tunnel turf turmoil turn tutor tweak twiddle
twig twin* twine twinge twinkle twirl twist twitch type typify xerox xray zap*
`; // VERBS: xerox/xray expand to xeroxes/xeroxed/xeroxing and xrays/xrayed/xraying;
// zap* doubles its consonant: zapped/zapping. These feed the hard-letter pools.

// ---- regular countable nouns (plural formed with sForm) ----
const NOUNS = `
actor album anchor angel angle animal ankle answer apple arch area arena argument arm army arrow art article
artist ash aspect asset athlete atom attack attempt author autumn avenue award baby back badge bag bail baker
balance ball balloon banana band bank banner bar bargain barn barrel base basket bath battery battle bay beach
bead beak beam bean bear beard beast bed bee beef beer beetle beggar bell belt bench berry berth bet beverage
bicycle bid bill billion bird birth bit bite blade blame blanket blast blaze blend blessing blind block blood
bloom blossom blow blue blunder blur board boat bobbin body boil bolt bomb bond bone bonus book boot border
boss botany bottle bottom bounce bound bow bowl box boy brain branch brand brass brave bread break breakfast
breath breeze brick bride bridge bridle brief brigade bright rim brine brother brow brush bubble buck bucket
bud budget buffalo bug build bulb bulk bull bullet bump bunch bundle burden burger burglar burial burn burst
bus bush business butter button buyer buzz cabin cable cage cake calendar calf call calm camera camp campaign
can canal candle candy cane cannon canoe canvas cap cape capital captain car carbon card care career cargo
carol carpet carriage carrier carrot cart cartoon carver case cash casket castle cat catalog catch cattle
cauliflower cause cave ceiling cellar cement census center century cereal certain chain chair chalk champion
chance channel chant chaos chapter character charge charity chart chase chat cheap check cheek cheese cherry
chest chew chicken chief child chill chimney chin chip chocolate choice choir chop chorus chunk church churn
cider cigar circle circus citizen city civil claim class clause claw clay clean clear clerk click client
cliff climate climb clinic clip cloak clock cloth cloud club clue cluster clutch coach coal coast coat code
coffee coil coin cold collar colleague collection college colony color column comb comfort comic comment
commerce committee common company compass complex compound computer concept concert condition cone conference
conflict congress connection consent contact content contest context continent contract contrast control
cook cookie cool cop cope copy cord core cork corn corner correct cost cottage cotton couch cough council
count counter county couple course court cousin cover crack craft cradle cram crash crater crave crawl craze
cream creation creator credit creek crew crib cricket crime crisis critic crop cross crowd crown cruise crumb
crunch crush cry crystal cube cue culture cup curb cure curl current curse curtain curve cushion custom
customer cut cycle cylinder daily dairy daisy damage dance danger dare dark dart data date daughter dawn day
daze deal dealer dear debate debris debt decade decision deck declaration decrease decree deed deer defeat
defect defense deficit degree delay delight delivery demand democracy demise den denial dentist department
departure deposit depth derby descendant descent description desert design desk despair detail detective
device devil dew diagram dial diamond diary dice die diesel diet difference difficulty dig dilemma dimension
dime dine dinner dinosaur dip direction dirt disaster disc discipline discount discovery disease dish disk
dislike display distance distill district ditch dive diver division divorce dizzy dock doctor dog doll domain
dome donation donkey doom door dose dot double doubt dove down dozen draft dragon drain drama drape draw dream
dress drift drill drink drip drive driver drizzle droop drop drought drown drum duck dude duel due dull dump
dune dungeon dusk dust duty dwarf dwell dye dynamic eager eagle ear early earn earth ease east easy eater
ebony echo eclipse economy edge editor education eel effect effort egg ego eight elbow elder element elephant
elevator eleven elite elk elm email embargo embarrass embrace emerald emergency emit emotion empire employ
empty end enemy energy engine engineer english enjoy enlarge enough enrich enroll ensure enter enterprise
entertainment enthusiasm entry envelope envy episode equal equation equipment era eraser err error erupt
escape essay essence estate esteem estimate ethics etiquette evening event evidence evil evolution exam
example exceed excel except exchange excuse exercise exhaust exhibit exile exit expense experience expert
explanation explode export express extend extra extreme eye eyelid fabric face facility fact factor factory
fade fail fair faith fake fall false fame family famine famous fan fancy fang fare farm farmer fascinate
fashion fat fate father fatigue fault favor fear feast feather feature fee feed feel fellow fence fend ferry
festival fetch feud fever fiber fiction field fierce fiery fifteen fifth fight figure file fill film filter
final finance find fine finger finish fire firm fish fishing fist fit fix flag flame flash flat flavor flea
flee flesh flex flick flight fling flip float flock flood floor flour flow fluent fluff fluid fluke flute fly
foam focus fog foil fold folk follow fond food fool foot forbid force forecast foreign forest forge forget
fork form formal format former fortune forum forward fossil foster foul foundation founder fountain fox fraction
frame free freedom freeze freight fresh friction friend frog frost frown fruit fuel full fun fund funnel fur
furnace furniture furrow further fuss future gain galaxy gallery gamble game gap gape garden garment gasp
gate gather gauge gaze gear gem gender general generation generous gentle genuine gesture ghost giant gift
giggle gill ginger giraffe gird girl give glance glare glass gleam glide glimpse glint globe glory gloss glove
glow glue goal goat god gold golf good goose gorge gospel gossip govern governor grab grace grade grain grand
grant grape graph grasp grass grave graze grease great greed green greet grey grid grief grill grin grip grit
groan grocer groom gross ground group grove growth grub grudge grunt guarantee guard guess guest guide guilt
guitar gulp gum gun gush gust guy gym habit hack hail hair half hall halt hammer hamster hand handle hangar
happiness harbor hard hare harm harness harvest hat hatch hate haul hawk hazard head health heap hearing heart
heat heave heaven hedge heel height heir helicopter hell helmet help hem hen hence herb herd hero herring
hesitate hide high highlight hike hill hint hip hire hiss history hit hitch hoard hobby hockey hoe hoist hold
hole hollow home honesty honor hook hope horizon horn horror horse hose hospital host hotel hound hour house
hover howl huddle hug hull hum human humble humor hunt hurdle hurl hurry hurt husband hush hut hybrid hymn
ice icon idea ideal identity idol idle ignite ignore ill image imitate immediate immerse impact impair impart
impetus impose impress impulse inch incident incline include income increase index indict indoor industry
infant infect infer inflate inflict influence info inform inhale inherit initial inject injure ink inn inner
input inquiry insect insert inside insight insist inspect instance insult intact intake integrity intend
intense interest interfere intern interval intimidate invade invent invest invite involve iron island isolate
issue itch item ivory jacket jag jail jam jar jaw jazz jean jelly jerk jest jet jewel job join joke jolt
journal journey joy judge juice july jump june jungle junior junk jury just justice keen keeper kick kid kill
kind king kingdom kiss kit kite knee knife knock knot knowledge label labor lace lack ladder lady lag lake
lamb lamp land landscape lane language lantern lap lapse large lark laser lash last latch late laugh launch
laundry lava lavish law lawn lawsuit layer lazy lead leader leaf league leak lean leap learn lease leash least
leather lecture ledge leech leek leer legend leisure lemon lend length lens lent leopard lesson letter level
lever liability liar liberal liberty library license lick lid lie life lift light like limb limit limp line
link lion lip liquid list listen literature little live load loaf loan lobster local locate lock lodge log
logic lonely long look loom loop loose lord lose loss lot loud lounge love low lower luck luggage lumber lump
lunar lunch lung lure lurk lush lust luxury machine macro mad magazine magic magnet maid mail main major make
male mall mammal man manage mandate manner manual map marble march margin marine mark market marriage mask
mass master match mate material math matter maximum mayor maze meal mean measure meat mechanic medal media
medicine medium meet melody melon member memoir memory menace mend mental mention mentor menu merchant mercy
mere merge merit merry mesh message metal meter method middle midnight might mild mile milk mill mind mine
minimum minor mint minus miracle mirror miss mistake mist mix moan mob mobile mock mode model modern modest
moist mold mole moment monarch money monitor monkey monster month mood moon moor moose mop moral more morning
mosquito most moth mother motion motor mount mouse mouth move movie mud muffle mug mule multiply mumble
murder murmur muscle museum mushroom music musk must mute mutter muzzle mystery myth nail name nap narrate
narrow nation native natural nature navy near neat neck need needle negative neglect negotiate neighbor
neither nerve nest net network neutral news next nibble nice niche niece night noble nod noise nominate none
nonsense noodle noon norm normal north nose note nothing notice notion novel nuclear nude nuisance number
nurse nut oak obey object obligate observe obstacle obtain obvious occasion occupy occur ocean odd offer
office often oil olive omit once one onion online only onset open opera opinion opponent opportunity oppose
optic option orange orbit orchard order organ origin ornament other otter ounce out outcome outer outfit
outline output outside oval oven over owner oxygen oyster pace pack package pad paddle page pail pain paint
pair palace pale palm pan panel panic panorama panther paper parade parcel pardon parent park part partner
party pass passage passenger passion past patch path patience patient patrol pattern pause pave paw pawn pay
peace peak peanut pear peasant peek peel peep peer peg pen pencil penetrate pension pepper perceive perfect
perform perfume period permanent permit person perturb pest pet petition phase phenomenon philosophy phone
photo phrase piano pick picnic picture piece pig pigeon pile pill pillow pilot pin pinch pine pink pioneer
pipe pirate pit pitch pity pivot pizza place plain plan plane planet plant plaster plastic plate platform
play plead please pleasure pledge plenty plot plow ploy plug plumb plump plunge plural plus pocket poem poet
point poise poison polar pole police polish polite poll pond ponder pool poor pop pope popular pork port
portion portrait pose position possess post pot potato potential pottery pound powder power practice praise
prank prayer preach precede precise predict prefer premise premium prepare presence present preserve president
press pressure pretend pretty prevent price pride priest prime prince print prior prison privacy prize probe
problem proceed process produce profession professor profile profit program progress prohibit project promise
prompt proof proper propose prosper protect protest proud prove provoke prune pry psychology public publish
pudding puddle puff pull pulp pulse pump punch punish pupil pure purge purity purple purpose pursue push put
puzzle pyramid quack quail quaint quake quality quantity quarrel quarter queen quench query quest question
queue quick quiet quilt quit quota quote rabbit raccoon race rack radar radio radius rage raid rail rain raise
rake rally ram ranch random range rank rant rape rapid rare rash rate ratio rattle ravage raven raw ray reach
react read realm reap rear reason rebel recall receipt receive recess recipe recite reckon recommend record
recover redeem reduce reef refer reflect reform refresh refuge refuse regain regard region register regret
regular regulate reinforce reject relate relax release relief religion rely remark remedy remember remind
remit remote remove render renew rent repair repeat repel repent replace reply report represent reproduce
republic request require rescue research reserve reset reside resist resolve resort respect respond rest
restore restrict result resume retain retire return reveal revenue reverse review revise revive revolt reward
rhetoric rhyme rhythm rib ribbon rice rich rid ride ridge rifle right rigid rigor rim ring rinse riot ripe
ripple rise risk ritual rival river rivet roach road roam roar roast rob robe robust rock rocket rod role
roll romantic roof rookie room root rope rose rosy rot rotate rotten rough round route row royal rub rude rug
rule rumble rumor run rung rural rush rust ruthless rye sack sacred saddle safe saga sail saint salad salary
sale salon salt salute same sample sanction sand sane sap sash satin sauce sauna save saw say scale scan scar
scare scatter scene schedule scheme scholar school science scissors scoop scope scorch score scorn scout scowl
scramble scrap scrape scratch scream screen screw scribble scrub sculpt sea seal search season seat second
secret section sector secure seed seek seem segment seize select self sell semester semi senate senior sense
sentence separate sequence series serve session set settle severe sew shade shaft shame shampoo shape share
shark sharp shatter shave shear shed sheep sheet shelf shell shelter shift shine ship shiver shock shoe shoot
shop shore short shout shove show shower shred shriek shrill shrimp shrine shrink shroud shrub shrug shuffle
shun shut shy sick side sigh sight sign signal silence silk sill silly silver similar simmer simple sin since
sing single sink sip sir sister sit site situation size skate sketch ski skill skim skin skip skirt skull sky
slack slam slant slap slash slate slave slay sled sleep slender slice slick slide slight slim sling slip slit
slogan slope slot slow slug slum slump slur slush sly smack small smart smash smear smell smile smoke smooth
smother snack snail snake snap snare snarl snatch sneak sneer sneeze snicker sniff snipe snitch snoop snooze
snore snorkel snort snout snow snug soak soap soar sob soccer social sock soda sofa soft soil solar soldier
solid solve song soon soot sorrow sort soul sound soup sour source south space spare spark speak special speed
spell spend sphere spice spider spill spin spine spiral spirit spit spite splash splendid split spoil spoke
sponsor spoon sport spot spouse spout sprain sprawl spray spread spring sprint sprout spruce spry spy squad
squall square squash squat squeak squeal squeeze squelch squib squid squint squirm squirt stab stable stack
stadium staff stage stagger stain stair stake stale stalk stall stamp stand staple star stare start state
station statue status stay steady steak steal steam steel steep steer stem step stereo stern stew stick stiff
still sting stink stint stir stitch stock stomach stone stool stoop stop store storm story stove straight
strain strand strap straw stray streak stream street stress stretch stride strife strike string strip strive
stroke stroll strong structure struggle stub student studio study stuff stumble stump stunt stupid style
subject submit subscribe substance substitute subtle suburb succeed such sudden suffer sugar suggest suit
suite sulfur sum summary summer summit sun super supper supple supply support supreme sure surface surge
surplus surprise surrender surround survey survive suspect sustain swagger swallow swamp swap swarm sway sweat
sweep sweet swell swift swim swing swipe swirl switch swollen swoop sword syllable symbol symptom syndrome
system table tackle tag tail take tale talent talk tall tame tan tang tango tank tap tape target tarnish
tarry task taste tattoo taunt tavern tax teach team tear tease technical tee teen tell temper temple tempt
tenant tend tense tension tent term terrible territory terror test text than thank thaw theater theft theme
then theory therapy there thick thief thigh thin thing think third thirst thorn thorough thought thousand
thrash thread threat three thrill thrive throat throne throng throw thrust thumb thump thunder ticket tide
tidy tie tier tiger tight tile till tilt timber time timid tin tint tiny tip tire tissue title toast tobacco
today toddler toe together toil toilet token tomato tomb tone tongue tonight tool tooth top topic torch
tornado torrent toss total touch tough tour tout tow towel tower town toxic toy trace track trade tradition
tragic trail train trait transfer transform translate transmit transparent transport trap trash travel tray
tread treasure treat treaty tree trek tremble trench trend trial tribe trick trigger trim trio trip triumph
troop trot trouble trousers trout truce true trumpet trunk trust truth try tub tube tuck tuesday tuition
tumble tumor tune tunnel turkey turn tutor tweak tweed twelve twenty twice twig twin twine twinkle twirl
twist type typical ugly ulcer ultimate umbrella unable unaware unbearable unbelief uncertain uncle under
undo unfair unfold unhappy uniform unique unit unite universe unknown unleash unlike unlikely until unusual
unveil unwind update upgrade uphold upon upper upset urban urge usage use usual utensil utter vacant vacation
vacuum vague vain valid valley valuable value valve van vanish vapor variety various vary vast vault vehicle
veil vein velvet vendor vent venture venue verdict verify verse version very vessel veteran veto viable
vibrate vicious victory video view village vine vintage vinyl violin virtual virtue virus visa visible vision
visit visual vital vivid vocal voice volcano volume volunteer vomit vote voyage wage wager wagon waist wait
wake walk wall wallet wander want ward ware warm warn warp warrant wash wasp waste watch water wave waver wax
way wealth weapon wear weave web wed wedge weed week weep weigh weird welcome weld well west wet whale what
wheat wheel when where whether which while whine whip whirl whisk whisper whistle white who whole whom whose
why wide widow width wife wild will win wind window wine wing wink winner winter wipe wire wisdom wise wish
withdraw witness wobble wolf woman wonder wood wool word work world worm worn worry worship worth would wound
wrap wrath wreck wreath wrist write wrong yard yarn yawn year yearn yeast yell yellow yelp yes yet yield yoga
yoke yolk young youth zeal zebra zero zest zigzag zinc zip zone zoo zoom xebec xenon xylem xylitol xylophone zombie zipper zookeeper
`;

// ---- extra vocabulary: hard-letter coverage (x / z / j / v / q starts) + tech ----
// v3: +29 common words players actually try — thin pools topped up (k 49->59,
// y 35->46, q 86->89, j 134->136, v 146->150, u 83->85); trap letters stay
// small enough that Lexibot can still be stalled on them.
const EXTRA_WORDS = `
xenon xerox xylem xylophone xray xebec xeric xerography xmas xylitol onyx lynx jinx oryx ibex helix latex vortex cortex climax paradox sphinx
toolbox inbox detox annex appendix matrix proxy flux zany zealot zealous zenith zephyr zeppelin zillion zinnia zircon
zodiac zonal zonked zucchini zulu zumba zesty zoology quiche quinoa quiver quarry quartz quash quell valor vampire vanilla
vanity vase veal vector veer vegan veneer venom verge versus vest vitamin vowel voter vouch laptop desktop
website internet software hardware keyboard smartphone tablet charger robot camera laptop monitor screen
battery rocket satellite astronaut galaxy meteor comet orbit lunar solar nebula quasar pulsar zenith
jargon jasper jaunt jeep jester jigsaw jingle jitters jobless jockey jocular jogger jojoba joker jolly
jovial joyful jubilant judo jug juicy jumbo jumpy juror jute juvenile oxford oxide ozone oxygen oxbow
yacht yummy yeti yogurt yonder yap yodel yank kangaroo koala kiwi ketchup kidney kidnap kayak kernel kettle kitten
union united useful quill quirk queer jaguar joint verb victim villa viper
`;

// Verb roots whose past tense is irregular: keep the root, never invent -ed / -ing forms for it.
const IRREGULAR = new Set(['sell', 'send', 'set', 'shake', 'shed', 'shoot', 'stride', 'say', 'spin']);

// Generated forms that are not real words even though the rule produced them.
// ('dying', 'eying', 'toed', 'hoed' look odd as derivations but are real words, so they stay.)
const FORM_DENY = new Set(['becomed', 'doed']);

const words = new Set();
const addWord = (w) => {
  if (/^[a-z]{3,10}$/.test(w) && !FORM_DENY.has(w)) words.add(w);
};
const addPlain = (text) => {
  for (const w of text.split(/\s+/)) addWord(w.trim());
};

addPlain(PLAIN_WORDS);
addPlain(EXTRA_WORDS);

for (const token of VERBS.split(/\s+/)) {
  if (!token) continue;
  const dbl = token.endsWith('*');
  const root = dbl ? token.slice(0, -1) : token;
  addWord(root);
  if (IRREGULAR.has(root)) continue;
  addWord(sForm(root));
  addWord(pastForm(root, dbl));
  addWord(ingForm(root, dbl));
}

for (const token of NOUNS.split(/\s+/)) {
  if (!token) continue;
  addWord(token);
  addWord(sForm(token));
}

const sorted = [...words].sort();
const outPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'game', 'src', 'words-data.js');
const body = sorted.join(',');
writeFileSync(outPath, `// words-data.js — the embedded word bank for LAST LETTER (generated by tools/gen-words.mjs).\n// One comma-joined string of ${sorted.length} common English words, lengths 3-10; word-bank.js splits it at load.\nexport const WORDS_CSV = "${body}";\n`);
console.log(`words-data.js written: ${sorted.length} words, ${body.length} chars -> ${outPath}`);
const byFirst = {};
for (const w of sorted) byFirst[w[0]] = (byFirst[w[0]] || 0) + 1;
console.log('by first letter:', Object.entries(byFirst).map(([k, v]) => `${k}:${v}`).join(' '));
