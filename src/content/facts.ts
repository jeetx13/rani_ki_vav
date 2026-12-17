// Verbatim reference material from PRD §11. Editorial caveats are for authors.
export const factBank = {
  "F1": "Identity: Rani-ki-Vav stands on the Saraswati River's banks at Patan and was first built as a memorial to a king in the 11th century. It is designed as an inverted temple honouring the sanctity of water, in the Maru-Gurjara style. whc.unesco.org",
  "F2": "Layout: It is oriented east to west, with a stepped corridor starting at ground level, four pavilions whose storeys increase toward the west, a tank, and the well as a shaft. The well drops suddenly from a plain plateau. whc.unesco.org",
  "F3": "Published measurements: The tank measures 9.5 m by 9.4 m at 23 m depth, and the well at the western end is a shaft 10 m wide and 30 m deep. The whole monument measures roughly 65 m by 20 m by 28 m. Always write \"about\". whc.unesco.org Wikipedia",
  "F4": "Levels and sculptures: There are seven levels of stairs with sculptural panels, holding more than 500 principal sculptures and over a thousand minor ones. They combine religious, mythological and secular imagery, often referencing literature. whc.unesco.org",
  "F5": "Who and when: Construction is attributed to Queen Udayamati, spouse of the 11th-century Chaulukya king Bhima I, and it is generally assumed to be in his memory. Whether she was a widow when she commissioned it is disputed, and sources give different dates. Wikipedia",
  "F6": "Burial and restoration: Changes in the Saraswati's bed in the 13th century led to flood silt that preserved the monument for more than seven centuries. It no longer works as a water well. Excavations in the 1940s under Baroda State revealed it, and the ASI restored it from 1981 to 1987. whc.unesco.org Wikipedia",
  "F7": "Condition: Some pavilion storeys are missing, but the original design remains recognisable. Reconstructed elements are smooth and undecorated, so they can be told apart from the originals. whc.unesco.org",
  "F8": "Carvings: Vishnu's sculptures outnumber all others, including Sheshashayi Vishnu, Vishwarupa Vishnu and the Dashavatara. Durga is shown killing Mahishasura. Apsara carvings include one applying lip paint or chewing an aromatic twig and one warding off a monkey. A nagakanya appears with long hair and a swan, alongside celestial dancers in classical poses. Everyday scenes include a woman combing her hair at a mirror, writing a letter, and a mother pointing at the moon to distract her child. Patola-like lattice designs appear on the northern entrance wall, kirtimukhas and makaras decorate pillar bases and capitals, and horses, elephants and lions adorn pillars and mouldings. The well shaft has ornamented cantilevered brackets. Wikipedia",
  "F9": "Recognition: It was inscribed on the World Heritage List in 2014. Since July 2018 it has appeared on the reverse of the ₹100 note. whc.unesco.org Wikipedia"
} as const

export const claimRestrictions = [
  "An exact year of construction (sources give dates such as 1063 and 1032), or that the queen was a widow. Wikipedia",
  "A building material, or any measurement not in F3.",
  "Any claim that the real sun aligns with the structure, any temperature difference, or any ritual use.",
  "Visiting hours, ticket prices, or distances.",
  "How many levels or storeys survive, beyond \"some pavilion storeys are missing.\""
] as const

function referenceText(id: keyof typeof factBank) {
  return factBank[id].replace(/^[^:]+: /, '').replace(/(?: whc\.unesco\.org)?(?: Wikipedia)?$/, '')
}

export const factNotes = {
  F1: referenceText('F1'),
  F2: referenceText('F2'),
  F3: 'The tank measures about 9.5 m by 9.4 m at a depth of about 23 m. The shaft at the western end is about 10 m wide and 30 m deep. The whole monument measures about 65 m by 20 m by 28 m.',
  F4: referenceText('F4'),
  F5: referenceText('F5').split(' Whether')[0],
  F6: referenceText('F6'),
  F7: referenceText('F7'),
  F8: referenceText('F8'),
  F9: referenceText('F9'),
} as const
