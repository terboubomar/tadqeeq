import { PageHeader } from "@/components/workspace/PageKit";
import { PRODUCTS, productPageTitle } from "@/lib/products";
import { ProductName } from "@/components/ProductName";
import { createFileRoute } from "@tanstack/react-router";
import { AdsRoiPanel } from "@/components/ads-roi/AdsRoiPanel";

export const Route = createFileRoute("/_authenticated/promotions")({
  head: () => ({
    meta: [
      { title: productPageTitle("aaid") },
      {
        name: "description",
        content:
          "ارفع تقرير إعلانات هنقرستيشن لمعرفة الربح الحقيقي لكل حملة وفرع بعد الضريبة والعمولة وتكلفة الطعام وعرض التوصيل.",
      },
    ],
  }),
  component: PromotionsPage,
});

function PromotionsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        crumbs={[{ label: "الرئيسية", to: "/dashboard" }, { label: "التدقيق" }, { label: PRODUCTS.aaid.name }]}
        title={<ProductName product="aaid" />}
        subtitle="ارفع تقرير الإعلانات من بوابة هنقرستيشن: كم صرفت، كم جاب الإعلان، وكم بقي لك بعد الضريبة والعمولة وتكلفة الطعام وعرض التوصيل."
      />

      <AdsRoiPanel />
    </div>
  );
}
