// Editorial mood families, not transcriptions or per-song measurements.
// Sources for the collection themes are listed in README.md.
// Family, genres, texture, lead, tempo, scale, arrangement, vocal, languages,
// production direction and mood.
const current = [
 ["Nostalgia","Indie pop","Synthwave","Analog tape","Chorus guitar",108,"A minor","Verse / chorus song","Breathy vocals","en","Let the guitar wash widen into a bright final chorus","Wistful"],
 ["Intimacy","Bedroom pop","Alternative R&B","Intimate","Muted guitar",88,"E minor","Verse / chorus song","Natural lead","en","Start with a close dry voice and add a soft doubled refrain","Vulnerable"],
 ["Heartbreak","Indie rock","Dream pop","Wall of sound","Overdriven guitar",114,"E minor","Slow build","Bright tenor","en","Pull the drums out before a wide guitar refrain","Heartbroken"],
 ["Dance floor","Dance pop","Electro house","Festival","Bright synth pluck",128,"C major","Dance drop","Natural lead","en","Use a filtered build and a crisp four-on-the-floor release","Carefree"],
 ["Big stage","K-pop","Dance pop","Cinematic","Synth brass",119,"D major","Anthem","Layered choir","ko en","Trade short solo lines before a layered group response","Fearless"],
 ["Modern soul","Soul","Jazz pop","Live session","Electric piano",95,"C major","Verse / chorus song","Warm alto","en","Keep a loose pocket and let backing harmonies answer the lead","Smitten"],
 ["Storytelling","Chamber pop","Folk pop","Orchestral","Violin",103,"D major","Verse / chorus song","Natural lead","en","Use plucked strings in the verses and bowed strings in the refrain","Enchanted"],
 ["Island memories","Latin pop","Plena","Organic","Cuatro",99,"C major","Call and response","Natural lead","es","Build from hand percussion into a shared chorus and warm room sound","Homesick"],
 ["Disco revival","Disco","Funk","Retro","Fingerstyle bass",116,"A minor","Club edit","Bright tenor","en","Lock bass to kick and punctuate the groove with strings","Glamorous"],
 ["Open road","Country pop","Americana","Acoustic","Pedal steel",84,"D major","Acoustic ballad","Natural lead","en","Leave space for steel guitar replies between the lines","Free spirited"],
 ["Festival choir","Pop rock","Folk rock","Live session","Acoustic guitar",120,"C major","Duet","Mixed duet","en","Build from alternating verses to a crowd-sized unison ending","Connected"],
 ["Stadium party","Latin pop","Afrobeats","Groove-led","Brass",110,"D major","Call and response","Layered choir","es en","Layer syncopated percussion and a short crowd chant with brass replies","Victorious"],
]
const decade = [
 ["City nights","Synth pop","New wave","Retro","Analog synth",126,"A minor","Verse / chorus song","Bright tenor","en","Use a driving octave bass and a long neon synth tail","Nocturnal"],
 ["Acoustic love","Acoustic pop","Singer-songwriter","Stripped back","Acoustic guitar",78,"D major","Duet","Mixed duet","en","Keep fingerpicking close and let the voices meet in harmony","Devoted"],
 ["Piano tears","Piano pop","Soul","Sparse","Grand piano",72,"A minor","Acoustic ballad","Soulful belting","en","Open with bare piano and let the vocal grow into the last refrain","Grieving"],
 ["Melodic rap","Hip-hop","Trap","Bass heavy","Plucked strings",144,"E minor","Rap verse with sung hook","Melodic rap","en","Contrast half-time drums with bright melodic spaces","Ambitious"],
 ["Beach party","Reggaeton","Dancehall","Groove-led","Nylon guitar",94,"A minor","Verse / chorus song","Natural lead","es","Keep the dembow clear and alternate lead lines with guitar fills","Flirtatious"],
 ["Lagos sunset","Afrobeats","Highlife","Organic","Palm-muted guitar",105,"C major","Call and response","Natural lead","en","Weave offbeat guitars around shakers and gentle vocal answers","Joyful"],
 ["Late groove","Amapiano","Deep house","Minimal","Log drum",112,"E minor","Instrumental","Natural lead","","Let the bass enter late under airy chords and rolling percussion","Hypnotic"],
 ["Rio heat","Brazilian funk","Phonk","Bass heavy","Distorted bass",136,"A minor","Dance drop","Melodic rap","pt","Use clipped drums and stop-start bass with short vocal accents","Fierce"],
 ["Night drive","Alternative R&B","Trap soul","Spacey","Electric piano",76,"E minor","Verse / chorus song","Breathy vocals","en","Use a long reverb tail behind a dry intimate lead","Conflicted"],
 ["South Asian romance","Hindi film pop","R&B","Cinematic","Bansuri",86,"D major","Duet","Mixed duet","hi","Trade gentle flute phrases with the voices above hand drums","Romantic"],
 ["Desert evening","Arabic pop","Classical Arabic","Live session","Oud",92,"A minor","Slow build","Natural lead","ar","Begin with an oud solo and gradually layer hand percussion and strings","Passionate"],
 ["Midnight strings","Regional Mexican","Latin folk","Acoustic","Requinto",102,"E minor","Verse / chorus song","Natural lead","es","Bring in answering guitar phrases and a rounded acoustic bass","Resilient"],
 ["Tokyo lights","City pop","Jazz funk","Retro","Saxophone",114,"C major","Verse / chorus song","Soft soprano","ja","Let electric piano chords breathe between short saxophone phrases","Dreamy"],
 ["After school","Pop punk","Alternative rock","Driving","Distorted guitar",164,"D major","Anthem","Natural lead","en","Start with muted downstrokes and release into open power chords","Rebellious"],
 ["Late study","Lo-fi hip-hop","Jazz","Analog tape","Electric piano",74,"C major","Instrumental","Natural lead","","Use brushed drums and small variations in the chord voicings","Focused"],
 ["Soundtrack","Orchestral","Ambient","Cinematic","Cello",68,"E minor","Instrumental","Natural lead","","Build a low string pulse under distant brass and a slow swell","Suspenseful"],
 ["Soft landing","Ambient","Neo-classical","Minimal","Felt piano",60,"C major","Instrumental","Natural lead","","Leave long rests and allow each piano attack to decay fully","Serene"],
 ["Fast lane","Drum and bass","UK garage","Driving","Synth bass",172,"E minor","Instrumental","Natural lead","","Contrast skittering breaks with sustained warm pads","Energized"],
]
// Build the grid locally from scale degrees. Use more space at low tempos.
function motif(seed,bpm){
 let state=seed+71
 const next=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const degrees=[0,1,2,4,5,7]
 let step=0
 return Array.from({length:16},(_,i)=>{
   if(i===0||i===14)return 0
   if(i===15||i%4!==0&&next()<(bpm<90?.56:.31))return -1
   step=Math.max(0,Math.min(5,step+Math.floor(next()*5)-2))
   return degrees[step]
 })
}
const additionalSongs=[
 ["Choir","Gospel","Soul","Live session","Organ",90,"D major","Anthem","Layered choir","en","Build from one voice into a full choir response","Uplifted"],
 ["Celebration","Bhangra","Dance pop","Festival","Tumbi",122,"D major","Call and response","Natural lead","pa","Answer bright plucks with group vocals over dhol accents","Festive"],
 ["Waterfront","Bossa nova","Jazz pop","Acoustic","Nylon guitar",93,"C major","Duet","Mixed duet","pt","Leave room for two voices between soft syncopated chords","Tender"],
 ["Noir","Trip-hop","Dark pop","Sparse","Electric piano",82,"E minor","Verse / chorus song","Deep baritone","fr","Let the voice sit above dusty drums and sparse piano chords","Mysterious"],
 ["Summer","Afropop","Zouk","Groove-led","Clean guitar",109,"C major","Verse / chorus song","Bright tenor","sw","Interlock guitar phrases with a bouncing bass and an airy refrain","Playful"]
]
// One production brief per family, with individual mood, lead, tempo and key.
const banks={
 Music:[
 ["Jazz","Neo soul","Live session","Leave space for improvised replies over brushed drums","Suave/Saxophone/94/A|Relaxed/Electric piano/81/C|Confident/Trumpet/111/D"],
 ["Funk","Disco","Retro","Lock each bass accent to the kick and punctuate with strings","Groovy/Slap bass/113/E|Sparkling/Clavinet/119/D|Strutting/Brass/108/A"],
 ["House","UK garage","Driving","Use a shuffled percussion break and open the filter on the return","Electric/Organ/127/A|Weightless/Glass synth/130/C|Restless/Plucked bass/135/E"],
 ["Post-rock","Shoegaze","Wall of sound","Build guitar echoes into a sustained full-band crescendo","Cathartic/Distorted guitar/96/E|Soaring/Slide guitar/104/D|Bittersweet/Chorus guitar/86/A"],
 ["Flamenco","Latin jazz","Acoustic","Alternate handclaps and rhythmic string flourishes","Proud/Spanish guitar/118/A|Radiant/Marimba/107/D|Fiery/Violin/129/E"],
 ["Synthwave","Electro","Analog tape","Keep a motor pulse under wide analog chords","Retro rush/Analog synth/120/E|Moonlit/Arpeggiator/100/A|Optimistic/Synth brass/115/C"],
 ["Highlife","Afro jazz","Organic","Weave syncopated plucks between rolling percussion","Sunlit/Kora/108/C|Buoyant/Balafon/114/D|Easygoing/Clean guitar/98/A"],
 ["Classical","Chamber folk","Intimate","Pass a short motif between bowed and plucked strings","Graceful/Harp/84/D|Reflective/Cello/76/E"],
 ["Dub","Trip-hop","Minimal","Use deep bass, offbeat chords and fading delay throws","Hazy/Melodica/79/A|Laid back/Rhodes/85/C|Brooding/Synth bass/73/E"]
 ],
 OST:[
 ["Orchestral","Adventure score","Symphonic","Lift the theme from quiet strings into broad brass statements","Heroic/French horn/116/D|Triumphant/Trumpet/126/C|Against all odds/Cello/104/E"],
 ["Film noir","Jazz","Sparse","Leave a long pause between each clue and resolve on a muted chord","Suspicious/Muted trumpet/77/A|Undercover/Double bass/88/E|Uneasy/Bass clarinet/70/A"],
 ["Fantasy","Celtic folk","Orchestral","Introduce the setting with woodwinds and a shifting harp figure","Magical/Celesta/83/C|Ancient ruins/Uilleann pipes/72/E|Wonderstruck/Harp/98/D"],
 ["Science fiction","Electronic","Spacey","Transition from isolated pulses to vast layered harmonics","First contact/Modular synth/68/A|Zero gravity/Glass harmonica/59/C|Orbital descent/Bass synth/110/E"],
 ["Drama","Chamber music","Intimate","Let a solo line give way to a small string ensemble","Farewell/Viola/64/A|Reunion/Piano/78/D|Regret/Cello/69/E"],
 ["Action score","Industrial","Driving","Stack short ostinatos with escalating percussion and a hard ending","Pursuit/Taiko/152/E|Last stand/Low brass/138/A|Breakthrough/Electric cello/144/D"],
 ["Horror","Dark ambient","Experimental","Build tension with irregular silence and dissonant swells","Dread/Bowed metal/56/E|Haunted/Detuned piano/63/A|Panic/Tremolo strings/129/E"],
 ["Nature documentary","Minimalism","Organic","Reveal the landscape gradually through repeating textures","Awestruck/Marimba/94/D|Wild frontier/Bamboo flute/106/C|Ocean depths/Contrabass/62/A"],
 ["Comedy score","Swing","Acoustic","Use short pizzicato gestures and a sudden comic pause","Mischievous/Bassoon/121/C|Awkward/Clarinet/89/A|Whimsical/Xylophone/132/D"],
 ["Historical drama","Chamber folk","Cinematic","Open with a solitary instrument and end on a restrained cadence","Solemn/Oud/71/E|Noble/Violin/95/D"]
 ],
 Games:[
 ["Chiptune","Electro","Retro","Use short bright arpeggios over a bouncing square bass","Arcade joy/Pulse synth/144/C|Speed run/Square lead/168/D|Pixel peril/Chip bass/151/A"],
 ["Fantasy folk","Acoustic","Organic","Trade plucked melodies with a soft flute response","Cozy village/Lute/86/C|Tavern laughter/Fiddle/120/D|Secret trail/Ocarina/92/E"],
 ["Metal","Hybrid score","Aggressive","Alternate palm-muted riffs with double kick bursts","Boss rage/Distorted guitar/155/E|Final phase/Electric violin/170/A|Champion/Power chords/145/D"],
 ["Puzzle music","Minimalism","Sparse","Leave space around repeating tuned percussion","Curious/Kalimba/89/C|Deep logic/Vibraphone/78/A|Eureka/Marimba/112/D"],
 ["Cyberpunk","Techno","Industrial","Use a distorted pulse and metallic offbeat taps","Infiltration/Modular synth/115/E|Neon chase/Acid bass/139/A|System breach/Glitch synth/130/E"],
 ["Platformer","Jazz fusion","Playful","Shift accents between the lead and a springy bass","Bouncy/Steel pan/127/C|Sky high/Flute/133/D|Cheeky/Clarinet/116/A"],
 ["Survival","Dark ambient","Minimal","Place distant percussive signals behind a low drone","Isolation/Bowed bass/60/E|Stalking/Sub bass/72/A|Low supplies/Prepared piano/80/E"],
 ["Racing","Drum and bass","Driving","Keep forward motion through broken drums and filtered bass","Full throttle/Reese bass/174/E|Photo finish/Saw synth/166/D|Drift mode/Distorted bass/158/A"],
 ["Strategy","Orchestral","Martial","Build a measured march from low strings and restrained drums","Tactical/Snare drum/98/A|Commanding/Horns/110/D|Siege/Timpani/122/E"],
 ["Simulation","Lo-fi","Warm","Keep gentle patterns low in the mix for extended play","Peaceful farm/Acoustic guitar/80/C|Busy market/Mandolin/104/D|Rainy menu/Electric piano/75/A"]
 ],
 Ambient:[
 ["Drone","Electronic","Spacey","Let each chord bloom slowly into a wide stereo field","Floating/Glass pads/52/C|Infinite/Granular synth/55/D|Solitary/Low drone/48/E"],
 ["Meditation","Acoustic","Sparse","Let overtones decay before the next attack","Grounded/Singing bowls/54/D|Centered/Handpan/62/A|Mindful/Bamboo flute/58/C"],
 ["Sleep","Neo-classical","Soft","Avoid sharp attacks and let silence separate each phrase","Drowsy/Felt piano/50/C|Safe/Music box/56/D|Quiet comfort/Harp/60/A"],
 ["Downtempo","Lo-fi","Analog tape","Use a soft repeating pulse under closely voiced chords","Studious/Rhodes/76/E|Unhurried/Soft guitar/70/C|Reading nook/Vibraphone/73/D"],
 ["Space ambient","Minimalism","Ethereal","Use slow filter sweeps and small distant glints","Stargazing/Bell synth/64/A|Lunar calm/Chimes/53/E|Daybreak/Analog pad/66/D"],
 ["Nature ambient","Folk","Organic","Blend sustained acoustic tones with gentle field textures","Forest stillness/Native flute/65/E|Gentle rain/Kalimba/68/C|Ocean breeze/Nylon guitar/72/D"],
 ["Dark ambient","Drone","Cinematic","Let a distant tone reappear beneath a changing low texture","Desolate/Contrabass/49/A|Uncanny/Bowed glass/58/E|Shadowed/Bass flute/61/A"],
 ["Ambient dub","Deep house","Minimal","Keep a soft sub pulse behind dub echoes","Tranquil/Organ/85/C|Submerged/Filtered synth/80/E|Lucid/Plucked synth/90/D"],
 ["Chamber ambient","Classical","Intimate","Breathe between long bowed tones and sparse piano replies","Healing/Viola/63/D|Melancholy/Cello/59/A|Gentle longing/Violin/67/E"],
 ["New age","Acoustic","Warm","Use rippling arpeggios and a gradual rise in brightness","Renewed/Koto/72/D|Content/Harp/68/C|Hopeful/Santoor/82/D"]
 ]
}
const keys={A:"A minor",C:"C major",D:"D major",E:"E minor"}

const rows=[...current,...decade,...additionalSongs]
for(const [category,families] of Object.entries(banks)){
 for(const [a,b,texture,direction,variants] of families){
   for(const variant of variants.split("|")){
     const [name,instrument,bpm,key]=variant.split("/")
     const purpose={Music:"Instrumental arrangement",OST:"Film score cue",Games:"Seamless game loop with a matching opening and closing texture",Ambient:"Slow evolving soundscape without sudden peaks"}[category]
     rows.push([a,a,b,texture,instrument,Number(bpm),keys[key],"Instrumental","Natural lead","",purpose+". "+direction,name,category])
   }
 }
}
const grids=new Set()
function uniqueGrid(seed,bpm){
 let notes
 do {
   notes=motif(seed,bpm)
   seed+=rows.length
 } while(grids.has(notes.join()))
 grids.add(notes.join())
 return notes
}
export const moods=rows.map(([family,a,b,texture,instrument,bpm,scale,type,voice,codes,extra,name,bank],i)=>{
 const [language,secondLanguage=""]=codes.split(" ")
 const balance=[35,25,30,40][i%4]
 const blend=type==="Call and response"?"Call and response":type==="Duet"?"Alternate sections":
   type==="Slow build"?"Gradual crossover":type==="Dance drop"?"Genre switch at chorus":"Layered fusion"
 const draft={a,b,balance,blend,instrument,bpm,scale,type,voice,language,secondLanguage,
   mood:name,extra,notes:uniqueGrid(i,bpm),layers:[
     {kind:"Genre",name:a,weight:85-balance},
     {kind:"Genre",name:b,weight:balance},
     {kind:"Style",name:texture,weight:15}
   ]}
 const category=bank||(type!=="Instrumental"?"Songs":name==="Suspenseful"?"OST":"Music")
 if(!bank&&category==="OST")draft.extra="Film score cue. "+extra
 return {name,family,category,era:i<current.length?"2026":"Decade",draft}
})
