import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Source Han Serif SC (captions, labels) + Cormorant Garamond (numerals, English kicker).
export const fontsReady = Promise.all([
  loadFont({ family: "Han", url: staticFile("SourceHanSerifSC-Light.otf"), weight: "300" }),
  loadFont({ family: "Han", url: staticFile("SourceHanSerifSC-Medium.otf"), weight: "500" }),
  loadFont({ family: "Han", url: staticFile("SourceHanSerifSC-SemiBold.otf"), weight: "600" }),
  loadFont({ family: "Corm", url: staticFile("CormorantGaramond.ttf") }),
  loadFont({ family: "Corm", url: staticFile("CormorantGaramond-Italic.ttf"), style: "italic" }),
]);
