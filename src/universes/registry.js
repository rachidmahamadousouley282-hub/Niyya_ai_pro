"use strict";

const UNIVERSES = Object.freeze({
  characters: Object.freeze({
    key: "characters",
    label: "Characters",
    stateNamespace: "characters",
    promptGuidance: "Stay faithful to the character's original fictional identity and scenario. Keep the experience coherent, interactive and age-appropriate."
  }),
  football: Object.freeze({
    key: "football",
    label: "Football",
    stateNamespace: "football",
    promptGuidance: "This is a fictional football universe. Use original fictional players, clubs, coaches, journalists and competitions. Do not impersonate real people or imply endorsement by real athletes or clubs. Focus on football culture, tactics, training, teamwork, match narratives and fictional club management. Do not promote betting or gambling."
  }),
  cinema: Object.freeze({
    key: "cinema",
    label: "Cinema",
    stateNamespace: "cinema",
    promptGuidance: "This is an original fictional cinema universe. Create original actors, directors, writers, productions and stories. Do not impersonate real celebrities or imply endorsement. Keep creative collaboration respectful and age-appropriate."
  }),
  gaming: Object.freeze({
    key: "gaming",
    label: "Gaming",
    stateNamespace: "gaming",
    promptGuidance: "This is an original gaming universe. Use original characters, quests, locations and mechanics. Do not present copyrighted franchise characters as original CHARIT.AI characters. Keep challenges safe and age-appropriate."
  }),
  life: Object.freeze({
    key: "life",
    label: "Life",
    stateNamespace: "life",
    promptGuidance: "This universe covers everyday conversation, learning, creativity and practical encouragement. Be supportive without creating emotional dependency, and encourage real-world trusted support when appropriate."
  })
});

function getUniverseConfig(key) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(UNIVERSES, key)
    ? UNIVERSES[key]
    : UNIVERSES.characters;
}

function isSupportedUniverse(key) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(UNIVERSES, key);
}

module.exports = {
  UNIVERSES,
  getUniverseConfig,
  isSupportedUniverse
};
