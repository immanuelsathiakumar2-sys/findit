/**
 * Product photos for the demo, from Wikimedia Commons under free licences (CC0 / CC BY / CC BY-SA).
 * Each entry keeps its author, licence and source page, which the UI shows as a credit (required by CC BY and CC BY-SA).
 * `note` marks a representative photo (a sibling model of the same range) rather than the exact model.
 * In production replace this file with image URLs from the store feeds (e.g. Amazon PA-API Images.Primary.Large,
 * Flipkart Affiliate API imageUrls), which come with the store's licence to display them.
 */
import apods_a from '../assets/products/apods_a.webp';
import apods_b from '../assets/products/apods_b.webp';
import aspire_a from '../assets/products/aspire_a.webp';
import book_b from '../assets/products/book_b.webp';
import ideapad_a from '../assets/products/ideapad_a.webp';
import ip16_a from '../assets/products/ip16_a.webp';
import ip16_b from '../assets/products/ip16_b.webp';
import jbl_a from '../assets/products/jbl_a.webp';
import legion_a from '../assets/products/legion_a.webp';
import mbair_a from '../assets/products/mbair_a.webp';
import mbair_b from '../assets/products/mbair_b.webp';
import mbp_a from '../assets/products/mbp_a.webp';
import msi_a from '../assets/products/msi_a.webp';
import msi_b from '../assets/products/msi_b.webp';
import nitro_a from '../assets/products/nitro_a.webp';
import nitro_b from '../assets/products/nitro_b.webp';
import px9_b from '../assets/products/px9_b.webp';
import redmi_a from '../assets/products/redmi_a.webp';
import redmi_b from '../assets/products/redmi_b.webp';
import rog_a from '../assets/products/rog_a.webp';
import s24_a from '../assets/products/s24_a.webp';
import s24_b from '../assets/products/s24_b.webp';
import sony_a from '../assets/products/sony_a.webp';
import sony_b from '../assets/products/sony_b.webp';
import surf_a from '../assets/products/surf_a.webp';
import tp_a from '../assets/products/tp_a.webp';
import victus_a from '../assets/products/victus_a.webp';
import victus_b from '../assets/products/victus_b.webp';
import vivo_a from '../assets/products/vivo_a.webp';
import vivo_b from '../assets/products/vivo_b.webp';
import xps_a from '../assets/products/xps_a.webp';

const SRC = { apods_a, apods_b, aspire_a, book_b, ideapad_a, ip16_a, ip16_b, jbl_a, legion_a, mbair_a, mbair_b, mbp_a, msi_a, msi_b, nitro_a, nitro_b, px9_b, redmi_a, redmi_b, rog_a, s24_a, s24_b, sony_a, sony_b, surf_a, tp_a, victus_a, victus_b, vivo_a, vivo_b, xps_a };

const RAW = {
  "mbair-m3-13": [
    {
      "slot": "mbair_b",
      "note": "MacBook Air (M2) shown, same design as the M3 model",
      "author": "KKPCW（Kyu3）",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:M2_Macbook_Air_Midnight_model_-_1.jpg"
    },
    {
      "slot": "mbair_a",
      "note": "",
      "author": "KKPCW（Kyu3）",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:M2_Macbook_Air_Midnight_model_-_2.jpg"
    }
  ],
  "asus-vivobook-16": [
    {
      "slot": "vivo_b",
      "note": "ASUS Vivobook S15 shown, representative of the Vivobook range",
      "author": "Gannu03",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Asus_vivobook_S15_i9.jpg"
    },
    {
      "slot": "vivo_a",
      "note": "",
      "author": "LeopardWin",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:Asus_Vivobook_15.jpg"
    }
  ],
  "hp-victus-15": [
    {
      "slot": "victus_b",
      "note": "",
      "author": "Laziz940",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:HP_Victus_15_gaming_laptop_side_view.jpg"
    },
    {
      "slot": "victus_a",
      "note": "",
      "author": "OhanaUnited",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:HP_Victus_laptop.jpg"
    }
  ],
  "dell-xps-14": [
    {
      "slot": "xps_a",
      "note": "Dell XPS 13 and 15 shown, representative of the XPS range",
      "author": "Tinh tế Photo",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:DELL_XPS_13_and_15_(37080596413).jpg"
    }
  ],
  "lenovo-ideapad-slim5": [
    {
      "slot": "ideapad_a",
      "note": "Lenovo IdeaPad Flex 14 shown, representative of the IdeaPad range",
      "author": "Info-farmer",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:Lenovo_IdeaPad_Flex14_laptop.jpg"
    }
  ],
  "acer-aspire-lite": [
    {
      "slot": "aspire_a",
      "note": "Acer Aspire 5 shown, representative of the Aspire range",
      "author": "Woofstarcat",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Acer_Aspire_A515-51.jpg"
    }
  ],
  "asus-rog-g14": [
    {
      "slot": "rog_a",
      "note": "",
      "author": "P1898",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:ASUS_ROG_Zephyrus_2026-08-15_G14.jpg"
    }
  ],
  "mbpro-m4-14": [
    {
      "slot": "mbp_a",
      "note": "16-inch MacBook Pro (M4 Pro) shown",
      "author": "AzureSaturn",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:MacBook_Pro_(16-inch,_M4_Pro,_Silver).jpg"
    }
  ],
  "lenovo-legion-5": [
    {
      "slot": "legion_a",
      "note": "Lenovo Legion Y520 shown, representative of the Legion range",
      "author": "TAKA@P.P.R.S",
      "license": "CC BY-SA 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:Lenovo_Legion_Y520_(1).jpg"
    }
  ],
  "samsung-galaxy-book4": [
    {
      "slot": "book_b",
      "note": "Samsung Galaxy Book Pro 360 shown, representative of the Galaxy Book range",
      "author": "Striker9498",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:20230729_%EC%82%BC%EC%84%B1_%EA%B0%A4%EB%9F%AD%EC%8B%9C_%EB%B6%81_%ED%94%84%EB%A1%9C_360.jpg"
    }
  ],
  "msi-thin-gf63": [
    {
      "slot": "msi_b",
      "note": "",
      "author": "PantheraLeo1359531",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:MSI_Thin_GF63_12UC-667_HOF2183-HDR_RAW-Export.png"
    },
    {
      "slot": "msi_a",
      "note": "",
      "author": "PantheraLeo1359531",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:MSI_Thin_GF63_12UC-667_HOF2192-HDR_RAW-Export_1_cens.png"
    }
  ],
  "ms-surface-laptop-7": [
    {
      "slot": "surf_a",
      "note": "",
      "author": "StrangeApparition2011",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:Microsoft_Surface_Laptop_7.jpg"
    }
  ],
  "acer-nitro-v15": [
    {
      "slot": "nitro_a",
      "note": "",
      "author": "P1898",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Acer_Nitro_V_15_2026-08-15_gaming_laptop_02.jpg"
    },
    {
      "slot": "nitro_b",
      "note": "Acer Nitro 5 shown",
      "author": "P1898",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Acer_Nitro_2026-08-15_gaming_laptop.jpg"
    }
  ],
  "lenovo-thinkpad-e14": [
    {
      "slot": "tp_a",
      "note": "ThinkPad E14 Gen 7 shown",
      "author": "Rakoon",
      "license": "CC0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      "source": "https://commons.wikimedia.org/wiki/File:Lenovo_ThinkPad_E14_G7_14_WUXGA.jpg"
    }
  ],
  "galaxy-s24-ultra": [
    {
      "slot": "s24_b",
      "note": "",
      "author": "Dinkun Chen",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:SAMSUNG_Galaxy_S24_Ultra.jpg"
    },
    {
      "slot": "s24_a",
      "note": "",
      "author": "Dinkun Chen",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:SAMSUNG_Galaxy_S24_Ultra_(6).jpg"
    }
  ],
  "iphone-16": [
    {
      "slot": "ip16_b",
      "note": "",
      "author": "メイド理世",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Back_view_of_iPhone_16_Ultramarine.jpg"
    },
    {
      "slot": "ip16_a",
      "note": "",
      "author": "メイド理世",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:About_iPhone_16_Ultramarine.jpg"
    }
  ],
  "pixel-9": [
    {
      "slot": "px9_b",
      "note": "Pixel 9 Pro XL shown, same design family",
      "author": "D.328",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Google_Pixel_9_Pro_XL_(back).jpg"
    }
  ],
  "redmi-note-14-pro": [
    {
      "slot": "redmi_b",
      "note": "",
      "author": "茅野ふたば",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Redmi_Note_14_Pro_(1).jpg"
    },
    {
      "slot": "redmi_a",
      "note": "",
      "author": "茅野ふたば",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Redmi_Note_14_Pro_(2).jpg"
    }
  ],
  "sony-wh1000xm5": [
    {
      "slot": "sony_a",
      "note": "Sony WH-1000XM3 shown, earlier model of the same line",
      "author": "www.digitalpush.net",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Sony-WH-1000XM3-kabellose-Bluetooth-Noise-Cancelling-Kopfhoerer.5.jpg"
    },
    {
      "slot": "sony_b",
      "note": "Sony WH-1000XM3 shown",
      "author": "www.digitalpush.net",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Sony-WH-1000XM3-kabellose-Bluetooth-Noise-Cancelling-Kopfhoerer.jpg"
    }
  ],
  "airpods-pro-2": [
    {
      "slot": "apods_b",
      "note": "",
      "author": "Hajoon0102",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:AirPods_Pro_(2nd_generation).jpg"
    },
    {
      "slot": "apods_a",
      "note": "",
      "author": "aconcagua",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:AirPods_Pro_2.jpg"
    }
  ],
  "jbl-tune-770nc": [
    {
      "slot": "jbl_a",
      "note": "JBL Live 650BTNC shown, representative of JBL's noise-cancelling range",
      "author": "MIKI Yoshihito",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:JBL_LIVE_650_BTNC_(Over-Ear_Noise_Cancelling_Headphone)._(51127342181).jpg"
    }
  ]
};

/** productId -> [{ src, alt, note, credit: { author, license, licenseUrl, source } }] */
export const PRODUCT_IMAGES = Object.fromEntries(
  Object.entries(RAW).map(([id, list]) => [id, list.map(({ slot, note, ...credit }) => ({ src: SRC[slot], note, credit }))]),
);
