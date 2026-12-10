import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
// import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { AlertCircle } from "lucide-react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";

interface LowStockItem {
  _id: string;
  productTitle?: string;
  stock?: number;
  quantity?: number;
  reserved?: number;
  productImageUrl?: string;
  skuNo?: string;
  product?:
    | string
    | {
        _id?: string;
        productTitle?: string;
        skuNo?: string;
        productImageUrl?: string;
      };
  node?: string | { _id?: string; code?: string; name?: string; boxNumber?: number };
}

interface LowStockAlertProps {
  items: LowStockItem[];
  threshold?: number;
}

const normalizeItem = (item: LowStockItem) => {
  const product = typeof item.product === "object" && item.product ? item.product : {};
  const node = item.node;
  const nodeLabel =
    node && typeof node === "object"
      ? node.code || (node.boxNumber ? `BOX${node.boxNumber}` : node.name)
      : node;
  return {
    id: item._id,
    productTitle: item.productTitle ?? product.productTitle ?? "Unknown product",
    skuNo: item.skuNo ?? product.skuNo ?? "—",
    stock: item.quantity ?? item.stock ?? 0,
    reserved: item.reserved ?? 0,
    productImageUrl: item.productImageUrl ?? product.productImageUrl,
    nodeLabel: nodeLabel ?? "—",
  };
};

const LowStockAlert: React.FC<LowStockAlertProps> = ({ items, threshold = 5 }) => {
  const navigate = useNavigate();
  
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <Card className="mb-8">
      <CardHeader className="bg-amber-50">
        <CardTitle className="flex items-center text-amber-700">
          <AlertCircle className="mr-2 h-5 w-5" />
          Low Stock Alert
        </CardTitle>
        <CardDescription className="text-amber-600">
          The following products are running low on inventory (below {threshold} items)
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="space-y-3">
          {items.map((rawItem) => {
            const item = normalizeItem(rawItem);
            return (
              <div key={item.id} className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center">
                  {item.productImageUrl && (
                    <img
                      src={item.productImageUrl}
                      alt={item.productTitle}
                      className="w-10 h-10 mr-3 object-cover"
                    />
                  )}
                  <div>
                    <div className="font-medium">{item.productTitle}</div>
                    <div className="text-sm text-gray-500">
                      SKU: #{item.skuNo} · Location: {item.nodeLabel}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <Badge variant="outline" className={`${item.stock === 0 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    Stock: {item.stock}{item.reserved ? ` (${item.reserved} reserved)` : ""}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/dashboard/warehouse/movements")}
                  >
                    Review stock
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default LowStockAlert;
