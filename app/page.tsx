"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productSchema } from "@/lib/validations/productSchema";
import {
  fetchProduct,
  postProduct,
  patchProduct,
  removeProduct,
} from "@/lib/fetchProduct";
import { IProduct } from "@/lib/productType";
import z from "zod";
import { useState, useMemo } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Loader2,
  Package,
  DollarSign,
  FileText,
  Search,
  Filter,
  RefreshCw,
  BarChart3,
  TrendingUp,
  Shield,
  Zap,
  AlertCircle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast, Toaster } from "sonner";

type ProductFormData = z.infer<typeof productSchema>;

export default function ProductDashboard() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "price" | "newest" | "oldest">(
    "newest"
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // React Hook Form
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty, isValid },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      description: "",
    },
    mode: "onChange",
  });

  // React Query Hooks
  const {
    data: products = [],
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useQuery<IProduct[]>({
    queryKey: ["products"],
    queryFn: fetchProduct,
    staleTime: 1000 * 60 * 5,
    retry: 3,
  });

  // FIXED: Proper sorting logic with useMemo
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search filter
    if (searchTerm) {
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "price":
          comparison = a.price - b.price;
          break;
        case "newest":
        case "oldest":
          // For newest/oldest, sort by creation time (assuming MongoDB _id contains timestamp)
          // If you have createdAt field, use that instead
          const aTime = new Date(
            a._id.toString().substring(0, 8),
            16
          ).getTime();
          const bTime = new Date(
            b._id.toString().substring(0, 8),
            16
          ).getTime();
          comparison = aTime - bTime;
          break;
      }

      // Apply direction
      return sortDirection === "desc" ? comparison * -1 : comparison;
    });

    // Special handling for newest/oldest based on direction
    if (sortBy === "newest" && sortDirection === "desc") {
      // Already sorted newest first (descending time)
      return result;
    } else if (sortBy === "newest" && sortDirection === "asc") {
      // Oldest first (ascending time)
      return result.reverse();
    } else if (sortBy === "oldest" && sortDirection === "desc") {
      // Oldest first
      return result;
    } else if (sortBy === "oldest" && sortDirection === "asc") {
      // Newest first
      return result.reverse();
    }

    return result;
  }, [products, searchTerm, sortBy, sortDirection]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: postProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      reset();
      toast.success("Product created successfully!", {
        description: "The new product has been added to your catalog.",
        icon: "🎉",
      });
    },
    onError: () => {
      toast.error("Failed to create product", {
        description: "Please check your connection and try again.",
        icon: "❌",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProductFormData }) =>
      patchProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setEditingId(null);
      reset();
      toast.success("Product updated successfully!", {
        description: "Your changes have been saved.",
        icon: "✅",
      });
    },
    onError: () => {
      toast.error("Failed to update product", {
        description: "Please try again later.",
        icon: "⚠️",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: removeProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setDeleteConfirm(null);
      toast.success("Product deleted successfully!", {
        description: "The product has been removed from your catalog.",
        icon: "🗑️",
      });
    },
    onError: () => {
      toast.error("Failed to delete product", {
        description: "This product might be in use elsewhere.",
        icon: "🚫",
      });
    },
  });

  // Handlers
  const handleEdit = (product: IProduct) => {
    setEditingId(product._id);
    setValue("name", product.name);
    setValue("price", product.price);
    setValue("description", product.description || "");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    reset();
    toast.info("Edit cancelled", {
      description: "No changes were saved.",
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (deleteConfirm === id) {
      deleteMutation.mutate(id);
    } else {
      setDeleteConfirm(id);
      toast.warning(`Confirm deletion of "${name}"`, {
        description: "Click the trash icon again to confirm.",
        action: {
          label: "Cancel",
          onClick: () => setDeleteConfirm(null),
        },
        duration: 5000,
      });
      setTimeout(() => setDeleteConfirm(null), 5000);
    }
  };

  const onSubmit = (data: ProductFormData) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleSort = (newSortBy: "name" | "price" | "newest" | "oldest") => {
    if (sortBy === newSortBy) {
      // Toggle direction if clicking same sort
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      // Set new sort with default direction
      setSortBy(newSortBy);
      // Set default direction for each sort type
      if (newSortBy === "price") {
        setSortDirection("asc"); // Low to High by default
      } else if (newSortBy === "newest") {
        setSortDirection("desc"); // Newest first by default
      } else if (newSortBy === "oldest") {
        setSortDirection("asc"); // Oldest first by default
      } else {
        setSortDirection("asc"); // A-Z by default
      }
    }
  };

  // Calculate statistics
  const calculateStats = () => {
    const totalValue = products.reduce((sum, p) => sum + p.price, 0);
    const avgPrice = products.length > 0 ? totalValue / products.length : 0;
    const highestPrice =
      products.length > 0 ? Math.max(...products.map((p) => p.price)) : 0;
    const lowestPrice =
      products.length > 0 ? Math.min(...products.map((p) => p.price)) : 0;

    return { totalValue, avgPrice, highestPrice, lowestPrice };
  };

  const stats = calculateStats();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // Loading State
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-sky-200 dark:border-sky-800 border-t-sky-500 dark:border-t-sky-400 rounded-full animate-spin mx-auto"></div>
            <Package className="w-8 h-8 text-sky-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div>
            <p className="text-gray-600 dark:text-gray-400 font-medium">
              Loading Products
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
              Preparing your dashboard...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Toaster
        position="top-right"
        theme="system"
        richColors
        closeButton
        expand={true}
      />

      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-black p-4 md:p-6">
        {/* Header */}
        <header className="max-w-7xl mx-auto mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-sky-500 to-emerald-500 rounded-xl shadow-lg">
                  <Package className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-sky-600 to-emerald-600 bg-clip-text text-transparent">
                  Product Dashboard
                </h1>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Manage your product catalog with ease
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => refetch()}
                disabled={isRefetching}
                className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl text-gray-700 dark:text-gray-300 font-medium shadow-sm hover:shadow transition-all disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`}
                />
                {isRefetching ? "Refreshing..." : "Refresh"}
              </button>
              <div className="px-4 py-2 bg-gradient-to-r from-sky-500/10 to-emerald-500/10 dark:from-sky-500/20 dark:to-emerald-500/20 text-sky-600 dark:text-sky-400 rounded-xl border border-sky-200 dark:border-sky-800 font-semibold">
                {products.length} Products
              </div>
            </div>
          </div>
        </header>

        {/* Stats Cards */}
        <div className="max-w-7xl mx-auto mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">
                  Total Value
                </h3>
                <BarChart3 className="w-5 h-5 text-emerald-500" />
              </div>
              <p className="text-3xl font-bold text-gray-800 dark:text-white">
                ${stats.totalValue.toLocaleString()}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Combined inventory value
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">
                  Average Price
                </h3>
                <TrendingUp className="w-5 h-5 text-sky-500" />
              </div>
              <p className="text-3xl font-bold text-gray-800 dark:text-white">
                ${stats.avgPrice.toFixed(2)}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Mean product price
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">
                  Price Range
                </h3>
                <Zap className="w-5 h-5 text-amber-500" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-semibold text-gray-800 dark:text-white">
                  ${stats.lowestPrice.toFixed(2)} - $
                  {stats.highestPrice.toFixed(2)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Lowest to highest
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-gray-500 dark:text-gray-400 font-medium">
                  Status
                </h3>
                <Shield className="w-5 h-5 text-green-500" />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <p className="text-lg font-semibold text-gray-800 dark:text-white">
                  All Systems Go
                </p>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Dashboard is active
              </p>
            </div>
          </div>
        </div>

        <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
                  <div
                    className={`p-2 rounded-xl ${
                      editingId
                        ? "bg-amber-100 dark:bg-amber-900/30"
                        : "bg-emerald-100 dark:bg-emerald-900/30"
                    }`}
                  >
                    {editingId ? (
                      <Edit2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Plus className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                      {editingId ? "Edit Product" : "Create New Product"}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {editingId
                        ? "Modify existing product details"
                        : "Add a new product to your catalog"}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Product Name
                    </label>
                    <input
                      {...register("name")}
                      type="text"
                      placeholder="e.g., Smartphone Pro Max"
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/20 focus:outline-none transition-all"
                    />
                    {errors.name && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Price (USD)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <input
                        {...register("price", { valueAsNumber: true })}
                        type="number"
                        step="0.01"
                        placeholder="299.99"
                        className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/20 focus:outline-none transition-all"
                      />
                    </div>
                    {errors.price && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.price.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      {...register("description")}
                      rows={4}
                      placeholder="Detailed product description, features, and specifications..."
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/20 focus:outline-none transition-all resize-none"
                    />
                    {errors.description && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.description.message}
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting || !isDirty || !isValid}
                      className={`w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-white shadow-lg transition-all duration-300 ${
                        editingId
                          ? "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700"
                          : "bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
                      } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-emerald-500 disabled:hover:to-emerald-600`}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Processing...
                        </>
                      ) : editingId ? (
                        <>
                          <Check className="w-5 h-5" />
                          Save Changes
                        </>
                      ) : (
                        <>
                          <Plus className="w-5 h-5" />
                          Create Product
                        </>
                      )}
                    </button>

                    {editingId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="w-full mt-3 px-6 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-colors"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Products Section */}
          <div className="lg:col-span-2">
            {/* Search and Filter Bar */}
            <div className="mb-6 bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search products by name or description..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/20 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Sort Buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleSort("newest")}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        sortBy === "newest"
                          ? "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300"
                          : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <span>Newest</span>
                      {sortBy === "newest" &&
                        (sortDirection === "desc" ? (
                          <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUp className="w-3 h-3" />
                        ))}
                    </button>

                    <button
                      onClick={() => handleSort("oldest")}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        sortBy === "oldest"
                          ? "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300"
                          : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <span>Oldest</span>
                      {sortBy === "oldest" &&
                        (sortDirection === "asc" ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : (
                          <ArrowDown className="w-3 h-3" />
                        ))}
                    </button>

                    <button
                      onClick={() => handleSort("price")}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        sortBy === "price"
                          ? "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300"
                          : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <span>Price</span>
                      {sortBy === "price" &&
                        (sortDirection === "asc" ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : (
                          <ArrowDown className="w-3 h-3" />
                        ))}
                    </button>

                    <button
                      onClick={() => handleSort("name")}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        sortBy === "name"
                          ? "bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300"
                          : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <span>Name</span>
                      {sortBy === "name" &&
                        (sortDirection === "asc" ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : (
                          <ArrowDown className="w-3 h-3" />
                        ))}
                    </button>
                  </div>
                </div>
              </div>

              {/* Sort Info */}
              <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                {sortBy === "newest" &&
                  sortDirection === "desc" &&
                  "Showing newest products first"}
                {sortBy === "newest" &&
                  sortDirection === "asc" &&
                  "Showing oldest products first"}
                {sortBy === "oldest" &&
                  sortDirection === "asc" &&
                  "Showing oldest products first"}
                {sortBy === "oldest" &&
                  sortDirection === "desc" &&
                  "Showing newest products first"}
                {sortBy === "price" &&
                  sortDirection === "asc" &&
                  "Showing lowest price first"}
                {sortBy === "price" &&
                  sortDirection === "desc" &&
                  "Showing highest price first"}
                {sortBy === "name" && sortDirection === "asc" && "Showing A-Z"}
                {sortBy === "name" && sortDirection === "desc" && "Showing Z-A"}
              </div>
            </div>

            {/* Products Grid */}
            {isError ? (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-8 text-center">
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-6 h-6 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                  Failed to Load Products
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Unable to fetch products from the server. Please check your
                  connection.
                </p>
                <button
                  onClick={() => refetch()}
                  className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl transition-colors shadow-sm"
                >
                  Retry Connection
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Package className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                  {searchTerm ? "No Results Found" : "No Products Yet"}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
                  {searchTerm
                    ? `No products match "${searchTerm}". Try a different search term.`
                    : "Start by creating your first product using the form on the left."}
                </p>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="px-6 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-colors"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="mb-4 flex justify-between items-center">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Showing {filteredProducts.length} of {products.length}{" "}
                    products
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {sortBy === "price" &&
                      sortDirection === "asc" &&
                      "↑ Low to High"}
                    {sortBy === "price" &&
                      sortDirection === "desc" &&
                      "↓ High to Low"}
                    {sortBy === "newest" &&
                      sortDirection === "desc" &&
                      "↑ Newest First"}
                    {sortBy === "newest" &&
                      sortDirection === "asc" &&
                      "↓ Oldest First"}
                    {sortBy === "oldest" &&
                      sortDirection === "asc" &&
                      "↑ Oldest First"}
                    {sortBy === "oldest" &&
                      sortDirection === "desc" &&
                      "↓ Newest First"}
                    {sortBy === "name" && sortDirection === "asc" && "↑ A to Z"}
                    {sortBy === "name" &&
                      sortDirection === "desc" &&
                      "↓ Z to A"}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredProducts.map((product) => (
                    <div
                      key={product._id}
                      className="group bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-lg border border-gray-200 dark:border-gray-700 hover:border-sky-300 dark:hover:border-sky-700 transition-all duration-300"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-gradient-to-br from-sky-100 to-emerald-100 dark:from-sky-900/30 dark:to-emerald-900/30 rounded-lg">
                              <Package className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                                {product.name}
                              </h3>
                              <div className="flex items-center gap-3 mt-2">
                                <span
                                  className={`px-3 py-1 rounded-full text-sm font-semibold border ${
                                    product.price === stats.highestPrice
                                      ? "bg-red-500/10 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                                      : product.price === stats.lowestPrice
                                      ? "bg-green-500/10 dark:bg-green-500/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800"
                                      : "bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                  }`}
                                >
                                  ${product.price.toFixed(2)}
                                  {product.price === stats.highestPrice && " ⬆"}
                                  {product.price === stats.lowestPrice && " ⬇"}
                                </span>
                                <span className="text-xs text-gray-500 dark:text-gray-500 font-mono">
                                  #{product._id.toString().slice(-8)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEdit(product)}
                            disabled={editingId === product._id}
                            className="p-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-gray-600 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              handleDelete(product._id, product.name)
                            }
                            disabled={deleteMutation.isPending}
                            className={`p-2 rounded-lg transition-colors ${
                              deleteConfirm === product._id
                                ? "bg-red-500 hover:bg-red-600 text-white"
                                : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"
                            }`}
                            title={
                              deleteConfirm === product._id
                                ? "Confirm Delete"
                                : "Delete Product"
                            }
                          >
                            {deleteConfirm === product._id ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="text-gray-600 dark:text-gray-300 line-clamp-2 mb-4">
                        {product.description || "No description provided."}
                      </p>

                      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                            {sortBy === "newest"
                              ? "Recently Added"
                              : sortBy === "oldest"
                              ? "Old Item"
                              : sortBy === "price"
                              ? product.price === stats.highestPrice
                                ? "Highest Price"
                                : product.price === stats.lowestPrice
                                ? "Lowest Price"
                                : "Mid Range"
                              : "Alphabetical"}
                          </span>
                        </div>
                        {editingId === product._id && (
                          <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-medium">
                            Editing Now
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="max-w-7xl mx-auto mt-12 pt-6 border-t border-gray-200 dark:border-gray-800">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span>System Status: Operational</span>
              </div>
              <span>•</span>
              <span>Version 2.1.0</span>
            </div>
            <div>
              <span className="text-gray-400 dark:text-gray-500">
                Product Management Dashboard • {new Date().getFullYear()}
              </span>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
