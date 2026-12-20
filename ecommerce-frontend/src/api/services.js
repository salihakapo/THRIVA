import api from "./axios";

// ============= AUTH SERVICES =============
export const authService = {
  register: (username, password) =>
    api.post("/auth/register", { username, password }),

  login: (username, password) =>
    api.post("/auth/login", { username, password }),
};

// ============= PRODUCT SERVICES =============

export const productService = {
  getAllProducts: (page = 0, size = 10, filters = {}) =>
    api.get("/products", {
      params: { page, size, ...filters },
    }),

  getBestSellers: (limit = 8) =>
    api.get("/products/best-sellers", {
      params: { limit },
    }),

  getProductById: (id) =>
    api.get(`/products/${id}`),

  createProduct: (productData) =>
    api.post("/products", productData),

  updateProduct: (id, productData) =>
    api.patch(`/products/${id}`, productData),

  deleteProduct: (id) =>
    api.delete(`/products/${id}`),
};

// ============= CART SERVICES =============
export const cartService = {
  getCart: () => api.get("/cart"),

  addToCart: (productId, quantity, selectedColor, selectedSize) =>
    api.post("/cart", null, {
      params: {
        productId,
        quantity,
        selectedColor,
        selectedSize,
      },
    }),

  updateCartItem: (cartItemId, quantity) =>
    api.put(`/cart/${cartItemId}`, null, {
      params: { quantity },
    }),

  removeFromCart: (cartItemId) =>
    api.delete(`/cart/${cartItemId}`),
};

// ============= ORDER SERVICES =============
export const orderService = {
  checkout: (data) =>
    api.post("/orders/checkout", data),

  getMyOrders: (filters = {}) =>
    api.get("/orders", { params: filters }),

  getOrderById: (orderId) =>
    api.get(`/orders/${orderId}`),

  // Kullanıcı: Siparişe ait iade taleplerini listeler.
  getReturnRequestsByOrder: (orderId) =>
    api.get(`/orders/${orderId}/return-requests`),

  cancelOrder: (orderId) =>
    api.post(`/orders/${orderId}/cancel`),

  requestRefund: (orderId) =>
    api.post(`/orders/${orderId}/refund-request`),

  // Kullanıcı: Ürün bazlı kısmi iade talebi oluşturur.
  createReturnRequest: (orderId, items) =>
    api.post(`/orders/${orderId}/return-requests`, { items }),
};

// ============= PAYMENT SERVICES =============
export const paymentService = {
  getPayments: (filters = {}) =>
    api.get("/payments", { params: filters }),

  getPaymentByOrderId: (orderId) =>
    api.get(`/payments/order/${orderId}`),

  initiatePayment: (orderId) =>
    api.post("/payments/initiate", null, {
      params: { orderId },
    }),

  markPaymentSuccess: (paymentRef) =>
    api.post("/payments/success", null, {
      params: { paymentRef },
    }),

  markPaymentFailure: (paymentRef) =>
    api.post("/payments/failure", null, {
      params: { paymentRef },
    }),
};

// ============= ADMIN ORDER SERVICES =============
export const adminOrderService = {
  getAllOrders: (page = 0, size = 10, filters = {}) =>
    api.get("/admin/orders", {
      params: { page, size, ...filters },
    }),

  getAdminOrderById: (orderId) =>
    api.get(`/admin/orders/${orderId}`),

  updateOrderStatus: (orderId, status) =>
    api.put(`/admin/orders/${orderId}/status`, null, {
      params: { status },
    }),

  cancelOrder: (orderId) =>
    api.post(`/orders/admin/${orderId}/cancel`),

  markReturnReceived: (orderId) =>
    api.post(`/orders/admin/${orderId}/return-received`),

  inspectReturnedProduct: (orderId, restockable) =>
    api.post(
      `/orders/admin/${orderId}/return-inspection`,
      null,
      { params: { restockable } }
    ),

  // Admin: Kısmi iade talebini onaylar.
  approveReturnRequest: (returnRequestId) =>
    api.post(`/orders/admin/return-requests/${returnRequestId}/approve`),

  // Admin: Kısmi iade talebini reddeder.
  rejectReturnRequest: (returnRequestId) =>
    api.post(`/orders/admin/return-requests/${returnRequestId}/reject`),

  // Admin: İade edilen ürünü teslim alır.
  markReturnItemReceived: (returnItemId) =>
    api.post(`/orders/admin/return-items/${returnItemId}/received`),

  // Admin: İade edilen ürünü inceler.
  inspectReturnItem: (returnItemId, restockable) =>
    api.post("/orders/admin/return-items/inspection", {
      returnItemId,
      restockable,
    }),

  // Admin: İade işlemini tamamlar.
  completeReturnRequest: (returnRequestId) =>
    api.post(`/orders/admin/return-requests/${returnRequestId}/complete`),

  // Admin: Bütün iade taleplerini listeler.
  getAllReturnRequests: () =>
    api.get("/admin/orders/return-requests"),
};

// ============= ADMIN PAYMENT SERVICES =============
export const adminPaymentService = {
  getAllPayments: (page = 0, size = 10, filters = {}) =>
    api.get("/admin/payments", {
      params: { page, size, ...filters },
    }),

  approveRefund: (orderId) =>
    api.post(`/payments/refund/initiate/${orderId}`),

  rejectRefund: (orderId) =>
    api.post(`/payments/refund/reject/${orderId}`),

  completeRefund: (orderId) =>
    api.post(`/payments/refund/complete/${orderId}`),

  completeCancellationRefund: (orderId) =>
    api.post(`/payments/refund/complete-cancellation/${orderId}`),
};

// ============= CATEGORY SERVICES =============
export const categoryService = {
  getAllCategories: () =>
    api.get("/categories"),
};

// ============= COLOR SERVICES =============
export const colorService = {
  getAllColors: () =>
    api.get("/colors"),
};

// ============= ACTIVITY SERVICES =============
export const activityService = {
  getAllActivities: () =>
    api.get("/activities"),
};


// ============= REVIEW SERVICES =============
export const reviewService = {
  // Ürünün yorumlarını getirir.
  getProductReviews: (productId, sort = "newest") =>
    api.get(`/reviews/product/${productId}`, {
      params: { sort },
    }),

  // Giriş yapan kullanıcının yorumunu oluşturur.
  createReview: (productId, reviewData) =>
    api.post(`/reviews/product/${productId}`, reviewData),

  // Yorum düzenleme
  updateReview: (reviewId, reviewData) =>
    api.put(`/reviews/${reviewId}`, reviewData),

  // Yorum silme
  deleteReview: (reviewId) =>
    api.delete(`/reviews/${reviewId}`),

  // Admin: Bütün yorumları listeler.
  getAllReviewsForAdmin: () =>
    api.get("/reviews/admin"),

  // Admin: Herhangi bir yorumu siler.
  deleteReviewAsAdmin: (reviewId) =>
    api.delete(`/reviews/admin/${reviewId}`),
};


// ============= PRODUCT QUESTION SERVICES =============
export const productQuestionService = {
  // Ürüne ait soruları getirir.
  getProductQuestions: (productId) =>
    api.get(`/questions/product/${productId}`),

  // Giriş yapan kullanıcı ürün hakkında soru sorar.
  createQuestion: (productId, question) =>
    api.post("/questions", {
      productId,
      question,
    }),

  // Admin: Bütün ürün sorularını getirir.
  getAllQuestionsForAdmin: () =>
    api.get("/questions/admin"),

  // Admin: Ürün sorusunu cevaplar.
  answerQuestion: (questionId, answer) =>
    api.put(
      `/questions/admin/${questionId}/answer`,
      answer,
      {
        headers: {
          "Content-Type": "text/plain",
        },
      }
    ),
};
