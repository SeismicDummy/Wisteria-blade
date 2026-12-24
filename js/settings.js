/* Rules for settings. */
const Settings = (() => {
  const { find, create, clean, pick } = Choices(SETTINGS);
  const value = (settings, part) => find(part, settings[part]).value;

  return { create, clean, pick, value };
})();
