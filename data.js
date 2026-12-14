// One line per group:  "Group name|Bird 1,Bird 2,..."
// Edit freely - add, rename or move birds. Photos are matched by name (see README.txt).
const DATA = `Waterfowl|Philippine Duck,Wandering Whistling-Duck
Grebes|Little Grebe
Seabirds|Caspian Tern,Gull-billed Tern,Little Tern,Whiskered Tern
Shorebirds|Black-winged Stilt,Pied Stilt,Common Redshank,Common Sandpiper,Curlew Sandpiper,Eurasian Whimbrel,Far Eastern Curlew,Kentish Plover,Little Ringed Plover,Long-toed Stint,Marsh Sandpiper,Oriental Pratincole,Pacific Golden-plover,Red-necked Stint,Sanderling,Sharp-tailed Sandpiper,Wood Sandpiper,Barred Buttonquail
Herons & Allies|Black-crowned Night Heron,Cinnamon Bittern,Eastern Cattle-Egret,Great Egret,Gray Heron,Javan Pond-Heron,Little Egret,Little Heron,Malayan Night Heron,Medium Egret,Nankeen Night Heron,Pacific Reef-Heron,Purple Heron,Yellow Bittern
Rails & Allies|Barred Rail,Black-backed Swamphen,Eurasian Coot,Eurasian Moorhen,Plain Bush-hen,Watercock,White-breasted Waterhen,White-browed Crake
Pigeons & Doves|Asian Emerald Dove,Black-chinned Fruit-Dove,Oriental Turtle-Dove,Pink-necked Green-pigeon,Red Collared-Dove,Rock Pigeon,Zebra Dove
Raptors|Brahminy Kite,Black Kite,Osprey
Nocturnals|Australasian Grass-Owl,Luzon Boobook,Philippine Nightjar
Swifts|Gray-rumped Swiftlet
Swallows|Pacific Swallow
Woodswallows|White-breasted Woodswallow
Cuckoos|Lesser Coucal,Philippine Coucal
Parrots & Parakeets|Philippine Hanging-Parrot,Rose-ringed Parakeet
Bee-eaters|Blue-tailed Bee-eater,Rufous-crowned Bee-eater
Kingfishers|Collared Kingfisher,Common Kingfisher
Barbets|Coppersmith Barbet,Taiwan Barbet
Woodpeckers|Philippine Pygmy-woodpecker
Corvids|Oriental Magpie,Philippine Jungle Crow,Gray Treepie
Old-World Flycatchers|Oriental Magpie-Robin,Pied Bushchat,Blue Rock-Thrush,Taiwan Whistling-Thrush
Fantails|Philippine Pied-Fantail
Drongos|Black Drongo
Monarch Flycatchers|Black-naped Monarch
Cuckooshrikes|Pied Triller
Shrikes|Brown Shrike,Long-tailed Shrike
Bulbuls|Black Bulbul,Light-vented Bulbul,Philippine Bulbul,Visayan Bulbul,Yellow-vented Bulbul
Thornbills & Gerygones|Golden-bellied Gerygone
Grassbirds|Striated Grassbird
Cisticolas & Allies|Yellow-bellied Prinia,Gray-backed Tailorbird,Visayan Tailorbird,Lowland White-Eye,Swinhoe's White-eye,Warbling White-eye
Tree & Scimitar Babblers|Taiwan Scimitar-Babbler
Reed Warblers|Clamorous Reed Warbler
Sunbirds|Garden Sunbird
Pipits|Paddyfield Pipit
Old World Sparrows|Eurasian Tree Sparrow
Estrildids|Chestnut Munia,Scaly-breasted Munia,Java Sparrow
Old World Orioles|Black-naped Oriole
Starlings & Mynas|Asian Glossy Starling,Black-collared Starling,Common Myna,Crested Myna,Javan Myna`;

// IUCN Red List status. Every bird is LC (Least Concern) unless listed here.
// Codes: EX EW CR EN VU NT LC DD NE   - checked against BirdLife/IUCN updates up to 2026, re-check at iucnredlist.org
const STATUS = {
  "Far Eastern Curlew": "EN",
  "Java Sparrow": "EN",
  "Curlew Sandpiper": "VU",
  "Red-necked Stint": "NT"
};
