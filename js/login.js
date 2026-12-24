/* Checks a username and password against the list in config.js. This is a game door, not real protection:
   anyone who reads the code of the page can find the password. */
const Login = (() => {
  const tidy = name => String(name ?? '').trim().toLowerCase();
  const check = (name, password) => LOGINS.some(login => tidy(name) === tidy(login.name) && password === login.password);
  return { check };
})();
