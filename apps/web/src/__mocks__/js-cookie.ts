const store: Record<string, string> = {};
const Cookies = {
  set: (key: string, value: string) => { store[key] = value; },
  get: (key: string) => store[key],
  remove: (key: string) => { delete store[key]; },
};
export default Cookies;
