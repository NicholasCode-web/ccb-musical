import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
	route('login', 'routes/login.tsx'),
	route('cadastro', 'routes/cadastro.tsx'),
	route('', 'routes/app-layout.tsx', [
		index('routes/home.tsx'),
		route('pessoas', 'routes/pessoas.tsx'),
		route('aulas', 'routes/aulas.tsx'),
		route('relatorios', 'routes/relatorios.tsx'),
		route('ajustes', 'routes/ajustes.tsx'),
		route('convites', 'routes/convites.tsx'),
		route('frequencia', 'routes/frequencia.tsx'),
		route('avaliacoes', 'routes/avaliacoes.tsx'),
		route('minha-ficha', 'routes/minha-ficha.tsx'),
		route('atividades', 'routes/atividades.tsx'),
		route('materiais', 'routes/materiais.tsx'),
		route('ensaios-regiao', 'routes/ensaios-regiao.tsx'),
	]),
	route('sitemap.xml', 'routes/sitemap.xml.ts'),
	route('robots.txt', 'routes/robots.txt.ts'),
	route('api/health', 'routes/api.health.ts'),
	route('api/exam/start', 'routes/api.exam.start.ts'),
	route('api/exam/submit', 'routes/api.exam.submit.ts'),
	route('api/exam/release', 'routes/api.exam.release.ts'),
	route('api/*', 'routes/api.$.ts'),
] satisfies RouteConfig;
