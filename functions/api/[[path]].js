import { handleApi } from "../_lib/shop.js";

export async function onRequest(context) {
  return handleApi(context.request, context.env);
}
