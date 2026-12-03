const db = new Map();

const seed = [
  { id: 1, name: 'Ana Torres', role: 'backend' },
  { id: 2, name: 'Luis Prado', role: 'frontend' },
  { id: 3, name: 'Marta Ruiz', role: 'qa' }
];

seed.forEach((u) => db.set(u.id, u));

module.exports = {
  all: () => [...db.values()],
  byId: (id) => db.get(Number(id)),
  create: ({ name, role }) => {
    const id = db.size + 1;
    const user = { id, name, role };
    db.set(id, user);
    return user;
  }
};