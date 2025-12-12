// app/api/users/data.ts

export let users = [
  { id: 1, name: "Ali", email: "ali@gmail.com" },
  { id: 2, name: "Sara", email: "sara@gmail.com" },
];

export function addUser(user: any) {
  users.push({ ...user, id: Date.now() });
}

export function updateUser(id: number, data: any) {
  users = users.map((u) => (u.id === id ? { ...u, ...data } : u));
}

export function deleteUser(id: number) {
  users = users.filter((u) => u.id !== id);
}
