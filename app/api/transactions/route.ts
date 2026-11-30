import { getUser } from "../../../lib/dal";
import { parseTransactionFilters, type TransactionSearchParams } from "../../../lib/transaction-filters";
import { getTransactions } from "../../../lib/transactions";

const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return Response.json({ message: "Cần đăng nhập." }, { status: 401, headers: privateHeaders });
    }

    const query = new URL(request.url).searchParams;
    const params: TransactionSearchParams = {};
    for (const key of ["type", "category", "from", "to"]) {
      const values = query.getAll(key);
      params[key] = values.length > 1 ? values : values[0];
    }
    const filters = parseTransactionFilters(params);
    if (!filters.success) {
      return Response.json({ message: "Bộ lọc không hợp lệ.", fieldErrors: filters.fieldErrors }, { status: 400, headers: privateHeaders });
    }

    const transactions = await getTransactions(user.id, filters.data);
    return Response.json({ transactions }, { headers: privateHeaders });
  } catch {
    return Response.json({ message: "Không tải được giao dịch. Hãy thử lại sau." }, { status: 500, headers: privateHeaders });
  }
}
