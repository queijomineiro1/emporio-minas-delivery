// Página antiga "Configurações do Delivery".
//
// O conteúdo dela foi consolidado no menu Definições
// (/painel/admin/definicoes), com as abas Geral, Endereço, Opções
// de Entrega, Horário de Funcionamento, Redes Sociais e Formas de
// Pagamento. Esta rota só redireciona, para não deixar duas telas
// de configuração conflitantes nem quebrar links antigos.
import { Navigate } from "react-router-dom";

export default function AdminDeliverySettingsPage() {
  return <Navigate to="/painel/admin/definicoes" replace />;
}
