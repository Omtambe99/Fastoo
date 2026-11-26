import { createBrowserRouter } from "react-router-dom";
import StorefrontLayout from "../components/StorefrontLayout";
import AdminLayout from "../components/AdminLayout";
import HomePage from "../features/catalog/HomePage";
import CatalogPage from "../features/catalog/CatalogPage";
import ProductDetailPage from "../features/catalog/ProductDetailPage";
import CheckoutPage from "../features/checkout/CheckoutPage";
import OrdersPage from "../features/orders/OrdersPage";
import AdminDashboardPage from "../features/admin/AdminDashboardPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <StorefrontLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "catalog", element: <CatalogPage /> },
      { path: "product/:slug", element: <ProductDetailPage /> },
      { path: "checkout", element: <CheckoutPage /> },
      { path: "orders", element: <OrdersPage /> }
    ]
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [{ index: true, element: <AdminDashboardPage /> }]
  }
]);
