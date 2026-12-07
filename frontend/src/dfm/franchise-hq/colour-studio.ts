// Curated sRGB colour approximations, not physical metallic or fluorescent finishes.
export const COLOUR_ROLES = [
 {key:"primary_colour",label:"Primary",optional:false},
 {key:"secondary_colour",label:"Secondary",optional:false},
 {key:"tertiary_colour",label:"Tertiary",optional:true},
 {key:"accent_colour",label:"Accent",optional:true}
] as const;
export type ColourRole = typeof COLOUR_ROLES[number]["key"];
export type FranchisePalette = Record<ColourRole,string>;
// Owner-specified default catalogue, in the requested order. HEX values are proposed sRGB approximations.
export const FRANCHISE_COLOURS = [
  {
    "name": "Purple",
    "hex": "#800080"
  },
  {
    "name": "Dark Purple",
    "hex": "#38184D"
  },
  {
    "name": "Burgundy",
    "hex": "#651B2C"
  },
  {
    "name": "Dark Red",
    "hex": "#8B0000"
  },
  {
    "name": "Blood Red",
    "hex": "#B00020"
  },
  {
    "name": "Red",
    "hex": "#FF0000"
  },
  {
    "name": "Pink",
    "hex": "#FF69B4"
  },
  {
    "name": "Baby Pink",
    "hex": "#F4C2C2"
  },
  {
    "name": "Light Orange",
    "hex": "#FFB366"
  },
  {
    "name": "Dark Orange",
    "hex": "#FF8C00"
  },
  {
    "name": "Monaro Yellow",
    "hex": "#FFCC00"
  },
  {
    "name": "Yellow",
    "hex": "#FFFF00"
  },
  {
    "name": "Fluoro Yellow",
    "hex": "#F4FF00"
  },
  {
    "name": "Lime",
    "hex": "#B8E52E"
  },
  {
    "name": "Green",
    "hex": "#008000"
  },
  {
    "name": "Emerald Green",
    "hex": "#008F5D"
  },
  {
    "name": "Forrest Green",
    "hex": "#174B32"
  },
  {
    "name": "Midnight Blue",
    "hex": "#0B1838"
  },
  {
    "name": "Navy Blue",
    "hex": "#142B50"
  },
  {
    "name": "Ocean Blue",
    "hex": "#0077A8"
  },
  {
    "name": "Sapphire Blue",
    "hex": "#0F52BA"
  },
  {
    "name": "Sky Blue",
    "hex": "#74B9E6"
  },
  {
    "name": "Gun Metal Grey",
    "hex": "#414852"
  },
  {
    "name": "Grey",
    "hex": "#808080"
  },
  {
    "name": "Cream",
    "hex": "#F7E8CA"
  },
  {
    "name": "White",
    "hex": "#FFFFFF"
  },
  {
    "name": "Black",
    "hex": "#000000"
  },
  {
    "name": "Aqua",
    "hex": "#00FFFF"
  },
  {
    "name": "Turquoise",
    "hex": "#40E0D0"
  },
  {
    "name": "Dark Turquoise",
    "hex": "#00CED1"
  },
  {
    "name": "Teal",
    "hex": "#008080"
  },
  {
    "name": "Deep Teal",
    "hex": "#004C54"
  },
  {
    "name": "Cyan",
    "hex": "#00B7EB"
  },
  {
    "name": "Seafoam",
    "hex": "#8ED8C5"
  },
  {
    "name": "Mint Green",
    "hex": "#A8E6CF"
  },
  {
    "name": "Jade Green",
    "hex": "#00A896"
  },
  {
    "name": "Olive Green",
    "hex": "#708238"
  },
  {
    "name": "Fluoro Green",
    "hex": "#39FF14"
  },
  {
    "name": "Maroon",
    "hex": "#800000"
  },
  {
    "name": "Crimson",
    "hex": "#B91C36"
  },
  {
    "name": "Coral",
    "hex": "#FF796C"
  },
  {
    "name": "Magenta",
    "hex": "#FF00FF"
  },
  {
    "name": "Lavender",
    "hex": "#B8A3E4"
  },
  {
    "name": "Royal Blue",
    "hex": "#2447B2"
  },
  {
    "name": "Electric Blue",
    "hex": "#2979FF"
  },
  {
    "name": "Gold",
    "hex": "#D4AF37"
  },
  {
    "name": "Silver",
    "hex": "#B7BEC8"
  },
  {
    "name": "Copper",
    "hex": "#B87333"
  }
] as const;
// Retain the expanded colour families as additional optional choices.
export const COLOUR_FAMILIES = [
  {
    "label": "Red",
    "colours": [
      {
        "name": "Burgundy",
        "hex": "#651B2C"
      },
      {
        "name": "Maroon",
        "hex": "#800000"
      },
      {
        "name": "Crimson",
        "hex": "#B91C36"
      },
      {
        "name": "Scarlet",
        "hex": "#D72638"
      },
      {
        "name": "Fire red",
        "hex": "#F44336"
      },
      {
        "name": "Coral",
        "hex": "#FF796C"
      },
      {
        "name": "Rose",
        "hex": "#E95C78"
      },
      {
        "name": "Blush",
        "hex": "#F7B7BF"
      }
    ]
  },
  {
    "label": "Orange",
    "colours": [
      {
        "name": "Burnt orange",
        "hex": "#A84312"
      },
      {
        "name": "Copper",
        "hex": "#B87333"
      },
      {
        "name": "Rust",
        "hex": "#C65D28"
      },
      {
        "name": "Tangerine",
        "hex": "#F07818"
      },
      {
        "name": "Safety orange",
        "hex": "#FF5F00"
      },
      {
        "name": "Amber orange",
        "hex": "#FF9F1C"
      },
      {
        "name": "Apricot",
        "hex": "#F6B26B"
      },
      {
        "name": "Peach",
        "hex": "#FFD3AC"
      }
    ]
  },
  {
    "label": "Yellow & gold",
    "colours": [
      {
        "name": "Antique gold",
        "hex": "#95742A"
      },
      {
        "name": "Old gold",
        "hex": "#C5A028"
      },
      {
        "name": "Metallic gold",
        "hex": "#D4AF37"
      },
      {
        "name": "Mustard",
        "hex": "#D6A522"
      },
      {
        "name": "Athletic gold",
        "hex": "#FFB81C"
      },
      {
        "name": "Sunflower",
        "hex": "#F4D35E"
      },
      {
        "name": "Lemon",
        "hex": "#F7E72B"
      },
      {
        "name": "Pale yellow",
        "hex": "#FFF4B0"
      }
    ]
  },
  {
    "label": "Green",
    "colours": [
      {
        "name": "Forest",
        "hex": "#174B32"
      },
      {
        "name": "Bottle green",
        "hex": "#07553B"
      },
      {
        "name": "Racing green",
        "hex": "#004225"
      },
      {
        "name": "Emerald",
        "hex": "#008F5D"
      },
      {
        "name": "Kelly green",
        "hex": "#36A443"
      },
      {
        "name": "Grass",
        "hex": "#69B23F"
      },
      {
        "name": "Lime",
        "hex": "#B8E52E"
      },
      {
        "name": "Mint",
        "hex": "#A8E6CF"
      }
    ]
  },
  {
    "label": "Teal & turquoise",
    "colours": [
      {
        "name": "Deep teal",
        "hex": "#004C54"
      },
      {
        "name": "Petrol",
        "hex": "#145D67"
      },
      {
        "name": "Teal",
        "hex": "#008080"
      },
      {
        "name": "Jade",
        "hex": "#00A896"
      },
      {
        "name": "Turquoise",
        "hex": "#29C5B6"
      },
      {
        "name": "Aqua",
        "hex": "#48DDE0"
      },
      {
        "name": "Seafoam",
        "hex": "#8ED8C5"
      },
      {
        "name": "Ice mint",
        "hex": "#D1F5EF"
      }
    ]
  },
  {
    "label": "Blue",
    "colours": [
      {
        "name": "Midnight",
        "hex": "#0B1838"
      },
      {
        "name": "Navy",
        "hex": "#142B50"
      },
      {
        "name": "Steel blue",
        "hex": "#365F88"
      },
      {
        "name": "Royal blue",
        "hex": "#2447B2"
      },
      {
        "name": "Cobalt",
        "hex": "#0047AB"
      },
      {
        "name": "Azure",
        "hex": "#007BCE"
      },
      {
        "name": "Sky blue",
        "hex": "#74B9E6"
      },
      {
        "name": "Ice blue",
        "hex": "#C6E8FF"
      }
    ]
  },
  {
    "label": "Purple",
    "colours": [
      {
        "name": "Aubergine",
        "hex": "#38184D"
      },
      {
        "name": "Plum",
        "hex": "#63306B"
      },
      {
        "name": "Royal purple",
        "hex": "#663399"
      },
      {
        "name": "Violet",
        "hex": "#7946BF"
      },
      {
        "name": "Electric purple",
        "hex": "#9747FF"
      },
      {
        "name": "Orchid",
        "hex": "#C36BC9"
      },
      {
        "name": "Lavender",
        "hex": "#B8A3E4"
      },
      {
        "name": "Lilac",
        "hex": "#E4D5F8"
      }
    ]
  },
  {
    "label": "Pink",
    "colours": [
      {
        "name": "Wine",
        "hex": "#82244F"
      },
      {
        "name": "Magenta",
        "hex": "#B71375"
      },
      {
        "name": "Fuchsia",
        "hex": "#D92B9B"
      },
      {
        "name": "Hot pink",
        "hex": "#FF3D91"
      },
      {
        "name": "Raspberry",
        "hex": "#E75480"
      },
      {
        "name": "Bubblegum",
        "hex": "#F58FBE"
      },
      {
        "name": "Pastel pink",
        "hex": "#F8BAD4"
      },
      {
        "name": "Pale rose",
        "hex": "#FCE3ED"
      }
    ]
  },
  {
    "label": "Brown & earth",
    "colours": [
      {
        "name": "Espresso",
        "hex": "#38261C"
      },
      {
        "name": "Chocolate",
        "hex": "#583724"
      },
      {
        "name": "Chestnut",
        "hex": "#8C4B32"
      },
      {
        "name": "Terracotta",
        "hex": "#B66045"
      },
      {
        "name": "Tan",
        "hex": "#C49A6C"
      },
      {
        "name": "Khaki",
        "hex": "#B5A578"
      },
      {
        "name": "Sand",
        "hex": "#DDC6A0"
      },
      {
        "name": "Cream",
        "hex": "#F7E8CA"
      }
    ]
  },
  {
    "label": "Grey & silver",
    "colours": [
      {
        "name": "Charcoal",
        "hex": "#252A30"
      },
      {
        "name": "Graphite",
        "hex": "#414852"
      },
      {
        "name": "Slate",
        "hex": "#5C6877"
      },
      {
        "name": "Gunmetal",
        "hex": "#6D747D"
      },
      {
        "name": "Steel grey",
        "hex": "#89929C"
      },
      {
        "name": "Silver",
        "hex": "#B7BEC8"
      },
      {
        "name": "Light grey",
        "hex": "#D9DEE5"
      },
      {
        "name": "Platinum",
        "hex": "#E8EAED"
      }
    ]
  },
  {
    "label": "Black & white",
    "colours": [
      {
        "name": "Black",
        "hex": "#000000"
      },
      {
        "name": "Onyx",
        "hex": "#111111"
      },
      {
        "name": "Jet",
        "hex": "#1B1B1B"
      },
      {
        "name": "Off-black",
        "hex": "#292929"
      },
      {
        "name": "Ivory",
        "hex": "#FFFFF0"
      },
      {
        "name": "Pearl",
        "hex": "#F2F2F2"
      },
      {
        "name": "Snow",
        "hex": "#FAFAFA"
      },
      {
        "name": "White",
        "hex": "#FFFFFF"
      }
    ]
  },
  {
    "label": "High visibility",
    "colours": [
      {
        "name": "Neon red",
        "hex": "#FF1744"
      },
      {
        "name": "Neon orange",
        "hex": "#FF6D00"
      },
      {
        "name": "Neon yellow",
        "hex": "#F4FF00"
      },
      {
        "name": "Neon green",
        "hex": "#39FF14"
      },
      {
        "name": "Electric cyan",
        "hex": "#00E5FF"
      },
      {
        "name": "Electric blue",
        "hex": "#2979FF"
      },
      {
        "name": "Neon violet",
        "hex": "#D500F9"
      },
      {
        "name": "Neon pink",
        "hex": "#FF1493"
      }
    ]
  }
] as const;
export const SPORTING_PALETTES = [
  {
    "name": "Heritage navy & gold",
    "colours": {
      "primary_colour": "#142B50",
      "secondary_colour": "#D4AF37",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": "#B7BEC8"
    }
  },
  {
    "name": "Crimson & white",
    "colours": {
      "primary_colour": "#B91C36",
      "secondary_colour": "#FFFFFF",
      "tertiary_colour": "#252A30",
      "accent_colour": ""
    }
  },
  {
    "name": "Black & athletic gold",
    "colours": {
      "primary_colour": "#111111",
      "secondary_colour": "#FFB81C",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": ""
    }
  },
  {
    "name": "Forest & cream",
    "colours": {
      "primary_colour": "#174B32",
      "secondary_colour": "#F7E8CA",
      "tertiary_colour": "#D4AF37",
      "accent_colour": ""
    }
  },
  {
    "name": "Royal blue & white",
    "colours": {
      "primary_colour": "#2447B2",
      "secondary_colour": "#FFFFFF",
      "tertiary_colour": "#FFB81C",
      "accent_colour": ""
    }
  },
  {
    "name": "Maroon & sky",
    "colours": {
      "primary_colour": "#800000",
      "secondary_colour": "#74B9E6",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": ""
    }
  },
  {
    "name": "Teal & copper",
    "colours": {
      "primary_colour": "#004C54",
      "secondary_colour": "#B87333",
      "tertiary_colour": "#F2F2F2",
      "accent_colour": ""
    }
  },
  {
    "name": "Purple & silver",
    "colours": {
      "primary_colour": "#663399",
      "secondary_colour": "#B7BEC8",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": ""
    }
  },
  {
    "name": "Orange & graphite",
    "colours": {
      "primary_colour": "#FF5F00",
      "secondary_colour": "#414852",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": ""
    }
  },
  {
    "name": "Midnight & mint",
    "colours": {
      "primary_colour": "#0B1838",
      "secondary_colour": "#A8E6CF",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": ""
    }
  },
  {
    "name": "Sand & espresso",
    "colours": {
      "primary_colour": "#DDC6A0",
      "secondary_colour": "#38261C",
      "tertiary_colour": "#FFFFFF",
      "accent_colour": ""
    }
  },
  {
    "name": "Onyx & neon lime",
    "colours": {
      "primary_colour": "#111111",
      "secondary_colour": "#39FF14",
      "tertiary_colour": "#E8EAED",
      "accent_colour": ""
    }
  }
] as const;
export function isHexColour(value:string):boolean {return /^#[0-9a-f]{6}$/i.test(value);}
export function normaliseHexColour(value:string):string|null {
 const hex=value.trim().replace(/^#/,"");
 return /^[0-9a-f]{6}$/i.test(hex)?"#"+hex.toUpperCase():null;
}
function luminance(hex:string):number {
 if(!isHexColour(hex))throw new Error("Invalid HEX colour");
 const rgb=[1,3,5].map(i=>{const c=parseInt(hex.slice(i,i+2),16)/255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;});
 return 0.2126*rgb[0]!+0.7152*rgb[1]!+0.0722*rgb[2]!;
}
export function colourContrast(a:string,b:string):number {
 const x=luminance(a),y=luminance(b);
 return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
export function readableInk(hex:string):"#000000"|"#FFFFFF" {
 return colourContrast(hex,"#000000")>=colourContrast(hex,"#FFFFFF")?"#000000":"#FFFFFF";
}
