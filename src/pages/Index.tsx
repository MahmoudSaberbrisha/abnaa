import { Layout } from "@/components/Layout"
import { Dashboard } from "@/components/Dashboard"

const Index = () => {
  return (
    <Layout 
      title="لوحة التحكم - جمعية أبناء الخيرية"
      subtitle="نظام إدارة المرافق والأصول والتشغيل المتكامل"
    >
      <Dashboard />
    </Layout>
  );
};

export default Index;
