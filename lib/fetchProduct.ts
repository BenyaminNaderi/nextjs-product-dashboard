// fetch product GET function
export async function fetchProduct() {
  const res = await fetch("/api/product");
  if (!res.ok) throw new Error("failed to fetch product");
  return res.json();
}

// fetch product POST function

export async function postProduct(data: {
  name: string;
  price: number;
  description: string;
}) {
  const res = await fetch(`/api/product`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) throw new Error("Failed to create product");
  return res.json();
}

export async function patchProduct(
  id: string,
  data: {
    name?: string;
    price?: number;
    description?: string;
  }
) {
  const res = await fetch(`/api/product/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("failed to update product");
  return res.json();
}

export async function removeProduct(id: string) {
  const res = await fetch(`/api/product/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete product");
  return res.json();
}
