/* Pawlez-vous breed guide.
   Each breed records the anatomy that changes how body language should be read
   (skull/muzzle, ear type, tail type, coat, size) plus breed-specific reading notes.
   skull: b = brachycephalic (short), m = medium, d = long
   ears:  bat | erect | semi | rose | drop | long | hidden (covered by coat)
   tail:  long | plumed | curled | screw | bob (natural bobtail or often docked) | otter | whip
   coat:  smooth | double | long | silky | curly | wire | shaggy */
(function (root) {
  'use strict';
  const B = (id, n, skull, ears, tail, coat, size, notes) => ({ id, n, skull, ears, tail, coat, size, notes: notes || [] });
  const BRACHY = 'Snorting, snoring and snuffling are airway sounds, not communication; noisy breathing while resting is worth mentioning to a vet. Very heat-sensitive: heavy panting can mean overheating rather than excitement.';
  const HERD = 'Herding breed: a fixed stare, low stalking posture, circling, nudging or nipping at heels in play are herding drives, not aggression.';
  const SIGHT = 'Rose ears fold back against the head at rest, so folded-back ears alone do NOT mean fear; ears lifting or pricking means interest. The tail is often carried low or tucked even when relaxed. Short bursts of "zoomies" are play.';
  const BREEDS = [
    B('akita', 'Akita', 'm', 'erect', 'curled', 'double', 'large', ['Often quiet and reserved with strangers; a still, aloof stance is breed-typical rather than fear.', 'May make low grumbling "talking" sounds when content.']),
    B('malamute', 'Alaskan Malamute', 'm', 'erect', 'plumed', 'double', 'large', ['"Woo-woo" talking and howling are typical and usually social, not distress.', 'Thick coat: panting or lying flat on cool floors can be heat management.']),
    B('aussie', 'Australian Shepherd', 'm', 'semi', 'bob', 'double', 'medium', [HERD, 'Merle colouring or pale eyes can make gaze direction and eye whites harder to judge.']),
    B('basenji', 'Basenji', 'm', 'erect', 'curled', 'smooth', 'small', ['Rarely barks: yodel-like "barroo" sounds are normal vocalisations.', 'Forehead wrinkles are permanent; don\'t read them as worry.']),
    B('basset', 'Basset Hound', 'm', 'long', 'long', 'smooth', 'medium', ['Long drooping ears hide ear position: read head carriage and body instead.', 'Droopy lower eyelids are anatomical, not sadness or tiredness.', 'Deep baying or howling is breed-typical, often excitement or scenting.']),
    B('beagle', 'Beagle', 'm', 'drop', 'long', 'smooth', 'small', ['Baying and howling are normal scent-hound voices, often excitement or frustration rather than distress.', 'Nose-down sniffing is usually engagement, unless it is used to turn away from something.']),
    B('bernese', 'Bernese Mountain Dog', 'm', 'drop', 'plumed', 'long', 'giant', ['Thick coat and big frame: heat stress comes on quickly, so heavy panting in warm conditions may be overheating.', 'Often calm and slow-moving; lying down a lot is breed-typical.', 'The long bushy tail is a useful signal.']),
    B('bichon', 'Bichon Frise', 'm', 'hidden', 'plumed', 'curly', 'small', ['Curly coat hides the ears and much of the face: rely on body, head and tail carriage.', 'A plumed tail carried over the back is the default.']),
    B('bloodhound', 'Bloodhound', 'd', 'long', 'long', 'smooth', 'large', ['Loose facial skin and droopy eyes are anatomical; they look "sad" at rest.', 'Drooling is normal, not stress.']),
    B('bordercollie', 'Border Collie', 'm', 'semi', 'long', 'double', 'medium', [HERD, 'Highly visual and quick to react to movement; sudden alertness to moving things is typical.']),
    B('borderterrier', 'Border Terrier', 'm', 'drop', 'long', 'wire', 'small', ['Wiry facial hair partly hides the mouth, so lip licks and tension are harder to see.']),
    B('boston', 'Boston Terrier', 'b', 'bat', 'screw', 'smooth', 'small', [BRACHY, 'Large, prominent eyes can show some white at rest; don\'t over-read "whale eye".']),
    B('boxer', 'Boxer', 'b', 'drop', 'long', 'smooth', 'large', ['The "kidney bean" wiggle, curving the whole body side to side, is a classic happy greeting.', 'Often makes "woo-woo" talking noises.', 'Short muzzle: snorting and drooling can be normal, and heavy panting may be heat.']),
    B('bullterrier', 'Bull Terrier', 'm', 'erect', 'long', 'smooth', 'medium', ['Small, deep-set eyes are hard to read; weight eye cues lightly.', '"Trancing" (very slow walking under hanging plants or fabric) is a known breed quirk.']),
    B('bulldog', 'Bulldog (English)', 'b', 'rose', 'screw', 'smooth', 'medium', ['The undershot jaw means lower teeth can show at rest: this is not a snarl.', BRACHY]),
    B('cavalier', 'Cavalier King Charles Spaniel', 'b', 'long', 'long', 'silky', 'small', ['Long feathered ears hide ear position: read the head and body.', 'Gentle and people-focused; following you closely is typical.']),
    B('cavapoo', 'Cavapoo', 'm', 'hidden', 'long', 'curly', 'small', ['A curly or wavy coat may hide the eyes and ears.']),
    B('chihuahua', 'Chihuahua', 'm', 'erect', 'long', 'smooth', 'toy', ['Trembling is common from cold or excitement, not only fear: check posture and context.', 'Large ears are very expressive: flattening them back is a clear worry signal.']),
    B('cockapoo', 'Cockapoo', 'm', 'hidden', 'long', 'curly', 'small', ['A curly coat may hide the eyes and ears.']),
    B('cocker', 'Cocker Spaniel', 'm', 'long', 'bob', 'silky', 'medium', ['Long ears hide ear position.', 'Working cockers often have docked tails; the whole-body wag is the better cue.']),
    B('corgi', 'Corgi (Pembroke)', 'm', 'erect', 'bob', 'double', 'small', [HERD, 'Big upright ears are very expressive.']),
    B('dachshund', 'Dachshund', 'd', 'drop', 'long', 'smooth', 'small', ['Loud, deep bark for its size; alert barking at sounds is breed-typical.', 'Long back: new reluctance to jump or stiff movement can be discomfort worth mentioning to a vet.']),
    B('dalmatian', 'Dalmatian', 'm', 'drop', 'long', 'smooth', 'large', ['Some Dalmatians show a "submissive grin" (lips drawn back over the front teeth) when greeting: a friendly appeasement display, not a snarl.']),
    B('doberman', 'Dobermann', 'd', 'drop', 'long', 'smooth', 'large', ['Ears may be cropped (upright) or natural (dropped), and tails docked or natural: check which before reading them.']),
    B('frenchie', 'French Bulldog', 'b', 'bat', 'screw', 'smooth', 'small', ['Flat faces move less, and people misread them as happy: never infer happiness from the face alone.', 'Bat ears stand upright at rest, so "ears up" is neutral; their direction carries the meaning.', BRACHY]),
    B('gsd', 'German Shepherd', 'd', 'erect', 'plumed', 'double', 'large', ['Large upright ears are very expressive: forward means focus, swivelled back means worry or appeasement.', 'Whining and "talking" to get attention are common.']),
    B('gsp', 'German Shorthaired Pointer', 'd', 'drop', 'bob', 'smooth', 'large', ['Freezing with a raised forepaw and a fixed stare can be "pointing" at something, not fear.']),
    B('golden', 'Golden Retriever', 'm', 'drop', 'plumed', 'long', 'large', ['Carrying a toy or object to greet people is a classic friendly retriever behaviour.', 'The feathered tail is a useful cue: watch wag width and height.']),
    B('dane', 'Great Dane', 'm', 'drop', 'whip', 'smooth', 'giant', ['Giant dogs lie around and move slowly; low activity is normal.']),
    B('greyhound', 'Greyhound', 'd', 'rose', 'whip', 'smooth', 'large', [SIGHT, 'Many sleep with their eyes partly open, and some "roo" (a group howl) for fun.']),
    B('jrt', 'Jack Russell Terrier', 'm', 'drop', 'bob', 'smooth', 'small', ['High arousal and quick reactions are breed-typical; stillness with a fixed stare can be prey focus.']),
    B('labradoodle', 'Labradoodle', 'm', 'hidden', 'long', 'curly', 'large', ['A curly or wavy coat may hide the eyes and ears.']),
    B('lab', 'Labrador Retriever', 'm', 'drop', 'otter', 'smooth', 'large', ['The thick "otter" tail is a good signal: wide, sweeping wags mean friendly excitement.', 'Very food-motivated: a fixed stare at food or at you near mealtimes is usually anticipation.']),
    B('lurcher', 'Lurcher', 'd', 'rose', 'whip', 'wire', 'large', [SIGHT]),
    B('maltese', 'Maltese', 'm', 'hidden', 'plumed', 'silky', 'toy', ['Long hair may hide the eyes and ears.', 'Trembling can be cold.']),
    B('schnauzer', 'Miniature Schnauzer', 'm', 'semi', 'bob', 'wire', 'small', ['The beard and eyebrows hide the mouth and brow: lip licks and tension are hard to see.', 'Alert barking is breed-typical.']),
    B('newfoundland', 'Newfoundland', 'm', 'drop', 'long', 'long', 'giant', ['Drooling is normal.', 'Heat-sensitive: heavy panting may be overheating.']),
    B('oes', 'Old English Sheepdog', 'm', 'hidden', 'bob', 'shaggy', 'large', ['Hair often covers the eyes and brow: mark them "not visible" and rely on head carriage, body, movement and sound.', 'The tail is usually absent or very short (natural bobtail or docked): read the rear-end wiggle instead.', HERD, 'A loud, deep bark is typical. The heavy coat makes panting in warm conditions likely to be heat.']),
    B('pom', 'Pomeranian', 'm', 'erect', 'plumed', 'double', 'toy', ['A plumed tail over the back is the default.', 'Trembling can be cold or excitement.']),
    B('poodle', 'Poodle', 'd', 'hidden', 'long', 'curly', 'medium', ['Drop ears sit inside the coat and are hard to read.', 'Tails may be docked in some countries.']),
    B('pug', 'Pug', 'b', 'rose', 'curled', 'smooth', 'small', ['Prominent eyes show some white at rest.', 'Reverse sneezing (loud snorting inhales) is common and usually harmless.', BRACHY]),
    B('rottweiler', 'Rottweiler', 'm', 'drop', 'long', 'smooth', 'large', ['Many make a low, rumbling "purr" when content, for example when being stroked: don\'t mistake it for a growl if the body is soft.']),
    B('stbernard', 'Saint Bernard', 'm', 'drop', 'long', 'long', 'giant', ['Heavy flews mean drooling is normal, not stress.', 'Droopy lower eyelids give a "sad" look that is anatomical.', 'Very heat-sensitive: heavy panting may be overheating.', 'Slow, deliberate movement and lots of lying down are breed-typical.']),
    B('samoyed', 'Samoyed', 'm', 'erect', 'curled', 'double', 'large', ['The upturned "Samoyed smile" is the resting mouth shape; don\'t read it as happiness on its own.', '"Talking" and howling are common.']),
    B('sharpei', 'Shar Pei', 'b', 'rose', 'curled', 'smooth', 'medium', ['Deep wrinkles and small, deep-set eyes hide facial expression; weight body cues heavily.']),
    B('shiba', 'Shiba Inu', 'm', 'erect', 'curled', 'double', 'small', ['A high-pitched "Shiba scream" often signals strong objection to handling rather than injury, but check for pain if it is unusual.', 'Can seem aloof; independence is breed-typical.']),
    B('shihtzu', 'Shih Tzu', 'b', 'hidden', 'plumed', 'silky', 'small', ['Hair over the eyes often hides them.', BRACHY]),
    B('husky', 'Siberian Husky', 'm', 'erect', 'plumed', 'double', 'medium', ['Huskies often "talk" and howl rather than bark; woo-woo vocalising is usually social or excited.', 'Blue or odd-coloured eyes can make eye whites less obvious.']),
    B('springer', 'Springer Spaniel', 'm', 'long', 'bob', 'silky', 'medium', ['Long ears hide ear position; the whole-body wag is a better cue than a docked tail.']),
    B('staffy', 'Staffordshire Bull Terrier', 'm', 'rose', 'long', 'smooth', 'medium', ['A wide, open "smile" and a whole-body wiggle are typical friendly greetings.', 'Rose ears fold back at rest.']),
    B('vizsla', 'Vizsla', 'd', 'drop', 'long', 'smooth', 'medium', ['Often stays in physical contact with their people; following closely is typical.']),
    B('weimaraner', 'Weimaraner', 'd', 'drop', 'bob', 'smooth', 'large', ['Light amber or grey eyes make the pupils and eye whites harder to judge.']),
    B('westie', 'West Highland White Terrier', 'm', 'erect', 'long', 'wire', 'small', ['Alert barking is breed-typical.']),
    B('whippet', 'Whippet', 'd', 'rose', 'whip', 'smooth', 'medium', [SIGHT, 'Shivering may simply be cold; the coat is thin.']),
    B('yorkie', 'Yorkshire Terrier', 'm', 'erect', 'long', 'silky', 'toy', ['Trembling can be cold.', 'Alert barking is breed-typical.']),
    B('mixed', 'Mixed or not sure', 'm', 'drop', 'long', 'smooth', 'medium', ['Breed unknown: work out the ear type, tail, muzzle and coat from the frames, and apply the matching guidance.'])
  ];
  const byId = Object.fromEntries(BREEDS.map(b => [b.id, b]));

  /* Colours: fur = head, ear = outer ear, muz = muzzle, blaze = white strip/chest, tan = brow dots,
     stripes/spots = pattern, stage = background gradient, accent = UI accent. */
  const C = (id, n, p) => ({ id, n, ...p });
  const COLOURS = [
    C('fawn', 'Fawn', { fur: '#ecb987', shade: '#d49a66', ear: '#ecb987', muz: '#9a6a4e', stage: ['#fbe6cf', '#efc59c'], accent: '#e2457a' }),
    C('cream', 'Cream', { fur: '#f3dcb6', shade: '#e2c08f', ear: '#f0d3a5', muz: '#d7b08a', stage: ['#fdf3e4', '#f2d9b5'], accent: '#d9467a' }),
    C('golden', 'Golden', { fur: '#e2a85a', shade: '#c78a3b', ear: '#d3964a', muz: '#e9b878', stage: ['#fdf0d6', '#f0cd8c'], accent: '#c2416c' }),
    C('red', 'Red', { fur: '#c9743f', shade: '#a85a2c', ear: '#b9652f', muz: '#d98d5c', stage: ['#fbe4d4', '#eeb08b'], accent: '#2f7d72' }),
    C('white', 'White', { fur: '#f7f4ef', shade: '#e3ddd5', ear: '#f1ece5', muz: '#ece5dc', stage: ['#eef4fb', '#cfe0f2'], accent: '#e0566d' }),
    C('black', 'Black', { fur: '#34302e', shade: '#211d1c', ear: '#2b2725', muz: '#3f3936', stage: ['#e8ecf6', '#b8c3dc'], accent: '#3f7ad9', dark: true }),
    C('chocolate', 'Chocolate', { fur: '#6b4632', shade: '#553524', ear: '#5d3b29', muz: '#80573f', stage: ['#f6e7de', '#dcb7a1'], accent: '#d4627f', dark: true }),
    C('grey', 'Grey or blue', { fur: '#8c8f98', shade: '#6f727b', ear: '#7c7f88', muz: '#9da0a8', stage: ['#edf1f6', '#c9d3df'], accent: '#e07a5f' }),
    C('brindle', 'Brindle', { fur: '#9b6b45', shade: '#6e4a2f', ear: '#7d5536', muz: '#3d2a1d', stripes: '#4a3222', stage: ['#f6e6d6', '#d9b48f'], accent: '#c94f6d' }),
    C('blackwhite', 'Black and white', { fur: '#34302e', shade: '#211d1c', ear: '#2b2725', muz: '#f7f4ef', blaze: '#f7f4ef', stage: ['#eef0f4', '#c8ccd6'], accent: '#e2457a', dark: true }),
    C('greywhite', 'Grey and white', { fur: '#f1efea', shade: '#d9d5ce', ear: '#9aa0a8', muz: '#f7f5f1', patch: '#9aa0a8', stage: ['#eef3f7', '#cdd8e2'], accent: '#3f88c5' }),
    C('tricolour', 'Tricolour', { fur: '#34302e', shade: '#211d1c', ear: '#2b2725', muz: '#f7f4ef', blaze: '#f7f4ef', tan: '#b66a35', stage: ['#f6ebe2', '#dfbfa5'], accent: '#c8553d', dark: true }),
    C('blacktan', 'Black and tan', { fur: '#34302e', shade: '#211d1c', ear: '#2b2725', muz: '#b66a35', tan: '#b66a35', stage: ['#f5ece4', '#d9bd9f'], accent: '#c8553d', dark: true }),
    C('redwhite', 'Red and white', { fur: '#c9743f', shade: '#a85a2c', ear: '#b9652f', muz: '#f7f4ef', blaze: '#f7f4ef', stage: ['#fbe9df', '#eec3a6'], accent: '#2f7d72' }),
    C('merle', 'Merle', { fur: '#9aa3ae', shade: '#7c8590', ear: '#4a5059', muz: '#b8bec6', spots: '#454b54', stage: ['#eef1f6', '#c9d0dc'], accent: '#b0558c' }),
    C('sable', 'Sable', { fur: '#c08a52', shade: '#8a5f36', ear: '#6b4a31', muz: '#d9a873', stage: ['#f8ead9', '#e1bb8c'], accent: '#2f7d72' })
  ];
  const colourById = Object.fromEntries(COLOURS.map(c => [c.id, c]));

  /* ---------- Illustration ---------- */
  function artFor(breeds) {
    const b = breeds.map(id => byId[id]).filter(Boolean);
    const first = b[0] || byId.mixed;
    const muzzle = first.skull === 'b' ? 'short' : first.skull === 'd' ? 'long' : 'medium';
    return { ears: first.ears, muzzle, shaggy: first.coat === 'shaggy' || (first.ears === 'hidden' && /curly|silky|shaggy/.test(first.coat)), wrinkles: first.id === 'sharpei' || first.id === 'pug' || first.id === 'bulldog' };
  }
  const EARS = {
    bat: ['M66 118 C40 84 30 36 52 20 C74 6 116 48 126 98 Z', 'M74 106 C54 80 46 44 60 33 C76 22 106 56 114 94 Z'],
    erect: ['M68 116 C60 80 50 40 56 16 C60 8 70 10 76 16 C96 40 116 66 126 94 Z', 'M77 104 C70 78 62 46 64 28 C68 26 72 28 76 32 C93 52 107 72 115 92 Z'],
    semi: ['M68 116 C60 86 54 56 60 38 C66 30 80 36 92 46 C104 58 118 76 126 94 Z', 'M76 104 C70 82 66 60 70 48 C76 44 86 50 94 58 C104 70 110 82 114 92 Z'],
    rose: ['M70 104 C56 92 46 80 52 72 C60 64 80 72 96 84 C104 90 110 96 112 100 Z', 'M74 98 C64 90 58 82 62 78 C68 74 82 80 92 88 Z'],
    drop: ['M88 86 C62 76 40 94 42 132 C44 162 56 176 68 172 C80 168 84 142 94 112 Z', null],
    long: ['M90 88 C60 78 34 104 36 154 C38 194 54 210 70 204 C86 198 90 164 98 118 Z', null],
    hidden: ['M92 88 C70 80 52 96 52 126 C52 150 62 160 72 158 C82 156 86 136 96 110 Z', null]
  };
  const MUZ = {
    short: { m: 'M84 172 C84 146 104 138 130 138 C156 138 176 146 176 172 C176 192 162 200 150 200 C141 200 134 195 130 190 C126 195 119 200 110 200 C98 200 84 192 84 172 Z', ny: 154, my: 164, ty: 180 },
    medium: { m: 'M90 176 C88 146 106 134 130 134 C154 134 172 146 170 176 C170 200 158 212 146 212 C139 212 134 208 130 203 C126 208 121 212 114 212 C102 212 90 200 90 176 Z', ny: 160, my: 171, ty: 190 },
    long: { m: 'M98 180 C96 146 110 128 130 128 C150 128 164 146 162 180 C162 210 152 224 142 224 C137 224 133 220 130 216 C127 220 123 224 118 224 C108 224 98 210 98 180 Z', ny: 168, my: 180, ty: 202 }
  };
  function dogSVG(art, pal) {
    const [eo, ei] = EARS[art.ears] || EARS.drop;
    const front = !ei; // drop-style ears hang in front of the head
    const mz = MUZ[art.muzzle] || MUZ.medium;
    const ink = '#2a1812', eyeHi = '#fff';
    const line = pal.dark ? '#e9e1d8' : ink;
    const earG = `<g class="ear"><path d="${eo}" fill="${pal.ear}"/>${ei ? `<path d="${ei}" fill="${pal.dark ? '#c98b98' : '#f2a1b2'}"/>` : ''}</g>`;
    const ears = `<g class="twitch" style="transform-box:fill-box;transform-origin:50% 100%">${earG}</g><g transform="translate(260 0) scale(-1 1)">${earG}</g>`;
    const head = 'M46 140 C46 92 86 70 130 70 C174 70 214 92 214 140 C214 186 180 214 130 214 C80 214 46 186 46 140 Z';
    let pattern = '';
    if (pal.stripes) pattern += [96, 112, 148, 164].map((x, i) => `<path d="M${x} ${84 + (i % 2) * 6} q${i < 2 ? -6 : 6} 18 ${i < 2 ? -2 : 2} 34" stroke="${pal.stripes}" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/>`).join('');
    if (pal.spots) pattern += '<circle cx="92" cy="104" r="11" fill="' + pal.spots + '" opacity=".7"/><circle cx="170" cy="118" r="8" fill="' + pal.spots + '" opacity=".7"/><circle cx="150" cy="86" r="6" fill="' + pal.spots + '" opacity=".6"/>';
    if (pal.patch) pattern += `<path d="M150 74 C178 78 204 98 210 128 C196 112 176 102 156 100 Z" fill="${pal.patch}" opacity=".85"/>`;
    if (pal.blaze) pattern += `<path d="M122 78 C126 74 134 74 138 78 L136 ${mz.ny - 14} L124 ${mz.ny - 14} Z" fill="${pal.blaze}"/>`;
    const tan = pal.tan ? `<circle cx="104" cy="111" r="6" fill="${pal.tan}"/><circle cx="156" cy="111" r="6" fill="${pal.tan}"/>` : '';
    const wr = art.wrinkles ? `<path d="M106 96 q24 -10 48 0 M110 104 q20 -7 40 0" stroke="${pal.shade}" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M114 98 q16 -8 32 0" stroke="${pal.shade}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;
    const fringe = art.shaggy ? `<path d="M52 128 C60 92 90 74 130 74 C170 74 200 92 208 128 C198 120 192 132 182 124 C174 136 166 124 158 134 C150 124 140 136 130 126 C120 136 110 124 102 134 C94 124 86 136 78 124 C68 132 62 120 52 128 Z" fill="${pal.fur}" stroke="${pal.shade}" stroke-width="2"/>` : '';
    const eyesY = art.shaggy ? 138 : 130;
    return `<g id="dogArt">${front ? '' : ears}
<path d="${head}" fill="${pal.fur}"/>${pattern}${wr}
<ellipse cx="84" cy="168" rx="13" ry="8" fill="#f27a9a" opacity="${pal.dark ? '.22' : '.32'}"/><ellipse cx="176" cy="168" rx="13" ry="8" fill="#f27a9a" opacity="${pal.dark ? '.22' : '.32'}"/>
${tan}
<g class="eyes"><g class="blink" style="transform-box:fill-box;transform-origin:50% 50%">
<circle cx="98" cy="${eyesY}" r="12.5" fill="${ink}" ${pal.dark ? 'stroke="#6b5a50" stroke-width="2"' : ''}/><circle cx="162" cy="${eyesY}" r="12.5" fill="${ink}" ${pal.dark ? 'stroke="#6b5a50" stroke-width="2"' : ''}/>
<circle cx="102.5" cy="${eyesY - 4.5}" r="4" fill="${eyeHi}"/><circle cx="166.5" cy="${eyesY - 4.5}" r="4" fill="${eyeHi}"/></g></g>
${fringe}
<path class="brw" d="M84 ${eyesY - 18} q10 -10 24 -6 M176 ${eyesY - 18} q-10 -10 -24 -6" stroke="${line}" stroke-width="4" fill="none" stroke-linecap="round"/>
<path class="brg" d="M86 ${eyesY - 24} l22 9 M174 ${eyesY - 24} l-22 9" stroke="${line}" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="${mz.m}" fill="${pal.muz}"/>
${front ? ears : ''}
<ellipse cx="130" cy="${mz.ny}" rx="16" ry="10.5" fill="${ink}"/><ellipse cx="124.5" cy="${mz.ny - 4}" rx="4.5" ry="2.2" fill="#fff" opacity=".5"/>
<path class="tongue" d="M121 ${mz.ty} q9 26 18 0 z" fill="#f27a9a" stroke="#c9506e" stroke-width="1.5"/>
<path d="M130 ${mz.ny + 10} v${mz.my - mz.ny}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
<path class="smile" d="M113 ${mz.my + 11} q17 13 34 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round" style="transition:opacity .3s"/>
<path class="flat" d="M116 ${mz.my + 16} q14 -3 28 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M66 214 q64 30 128 0" stroke="${pal.accent}" stroke-width="11" fill="none" stroke-linecap="round"/>
<circle cx="130" cy="232" r="9" fill="#ffd26a" stroke="#e0a93a" stroke-width="2"/>
<text class="zz" x="216" y="118">z</text><text class="zz" x="230" y="98" style="font-size:16px">z</text></g>`;
  }

  /* ---------- Reading guidance for the prompt ---------- */
  const EAR_TXT = {
    bat: 'large upright bat ears: upright is the resting default, so read DIRECTION (forward = focus; swivelled sideways or pinned back = worry/appeasement) and tension',
    erect: 'upright pricked ears: upright is the resting default and they are very expressive; forward and stiff = focus/arousal, rotating = monitoring sounds, sideways or flattened back = worry or appeasement',
    semi: 'semi-erect ears with tips that fold: watch the ear BASE lifting forward (interest) or rotating back and flattening (worry)',
    rose: 'rose ears that fold back against the head AT REST: folded back alone is neutral, not fear; lifting or pricking = interest; pinned tightly flat with other stress signs = worry',
    drop: 'drop (hanging) ears: read the ear BASE; lifted and forward at the base = attention, pulled back and flat against the head = worry or appeasement; the hanging part says little',
    long: 'long pendulous ears that largely hide ear position: give ears low weight and read head carriage, eyes and body instead',
    hidden: 'ears hidden in the coat: usually not readable; give them very low weight'
  };
  const TAIL_TXT = {
    long: 'a full tail that is a useful cue: height, stiffness, wag width and speed (loose sweeping wag = friendly; high, stiff, fast flag = high arousal; low or tucked = worry). If wag direction is visible, right-biased wags go with positive states (siniscalchi2013)',
    plumed: 'a plumed or bushy tail: a useful cue; carried high over the back may be its default, so read changes in height, stiffness and wag rather than position alone',
    whip: 'a thin whip tail that is often carried low or tucked even when relaxed: low alone is not worry; read changes and stiffness',
    otter: 'a thick otter tail: a useful cue; wide, sweeping wags = friendly excitement, held low and still = unsure',
    curled: 'a tail that curls over the back by default: uncurling and dropping usually signals uncertainty (or very deep relaxation); context decides',
    screw: 'a short screw tail with little signal value: use the rear-end wiggle and whole-body looseness instead (leaver2008)',
    bob: 'a natural bobtail or docked tail with little or no signal value: use the rear-end wiggle and whole-body looseness instead (leaver2008)'
  };
  const SKULL_TXT = {
    b: 'short, flat face (brachycephalic): faces like this move less and people misread them as happy (eretova2025, hobkirk2024), so never infer happiness from the face alone; snorting and snoring are airway noise (boas)',
    m: 'medium muzzle: facial cues are normally readable',
    d: 'long muzzle: mouth tension, lip licks and lip lifts are usually easy to see'
  };
  const COAT_TXT = {
    shaggy: 'a long shaggy coat that often covers the eyes and blurs the body outline: mark eyes and brow "not visible" when hidden; raised hackles are not visible',
    curly: 'a curly coat that can hide the ears, eyes and body outline; raised hackles are hard to see',
    silky: 'a long silky coat that can hide ear position and body outline',
    wire: 'a wiry coat with facial furnishings that can hide the mouth and brow',
    long: 'a long coat that softens the body outline; raised hackles are hard to see',
    double: 'a thick double coat: raised hackles may be hard to see; panting can be heat management',
    smooth: 'a short smooth coat: body tension, muscle definition and raised hackles are easy to see'
  };
  const SIZE_TXT = { toy: 'toy size: trembling is often cold or excitement, not only fear', small: 'small size', medium: 'medium size', large: 'large size', giant: 'giant size: moving slowly and lying down a lot are normal; overheats easily' };

  function guide(dog) {
    const ids = (dog.breeds || []).filter(id => byId[id]);
    if (!ids.length) ids.push('mixed');
    const bs = ids.map(id => byId[id]);
    const col = colourById[dog.colour];
    const sub = dog.pronoun === 'he' ? 'he' : dog.pronoun === 'they' ? 'they' : 'she';
    const lines = [];
    if (bs.length > 1) lines.push(`${dog.name || 'This dog'} is a MIX of ${bs[0].n} and ${bs[1].n}. Features vary in mixes: first check in the frames which ear type, tail, muzzle and coat ${sub} actually has, then apply the matching guidance from either breed below. Say in the "mixed_signals" or "context_inferred" field if a feature differs from what was expected.`);
    else lines.push(`${dog.name || 'This dog'} is a ${bs[0].n}.`);
    for (const b of bs) {
      lines.push(`${b.n}: ${SKULL_TXT[b.skull]}; ${EAR_TXT[b.ears]}; ${TAIL_TXT[b.tail]}; ${COAT_TXT[b.coat]}; ${SIZE_TXT[b.size]}.`);
      for (const n of b.notes) lines.push(` - ${n}`);
    }
    if (col) lines.push(`Colour: ${col.n.toLowerCase()}${col.dark ? ' (dark fur: eye whites stand out more, while facial detail and lip tension are harder to see)' : ''}.`);
    return lines.join('\n');
  }

  const api = { BREEDS, byId, COLOURS, colourById, artFor, dogSVG, guide };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Breeds = api;
})(typeof self !== 'undefined' ? self : this);
