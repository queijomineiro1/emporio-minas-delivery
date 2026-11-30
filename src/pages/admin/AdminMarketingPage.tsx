import { Tag, Megaphone, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AdminMarketingPage() {
  return (
    <Tabs defaultValue="coupons" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-serif font-bold">Marketing</h2>
        <TabsList>
          <TabsTrigger value="coupons">Cupons</TabsTrigger>
          <TabsTrigger value="campaigns">Campanhas</TabsTrigger>
          <TabsTrigger value="recurring">Recorrentes</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="coupons">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Tag className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Gestão de Cupons</p>
            <p className="text-sm">Acesse a área de Cupons no menu lateral para gerenciar.</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="campaigns">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Megaphone className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Campanhas</p>
            <p className="text-sm">Preparado para integração com email marketing e notificações.</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="recurring">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Clientes Recorrentes</p>
            <p className="text-sm">Análise de clientes que compram frequentemente.</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
