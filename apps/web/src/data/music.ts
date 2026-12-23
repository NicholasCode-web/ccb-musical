export type Student = {
	id: string;
	name: string;
	instrument: string;
	official: boolean;
	baptized: boolean;
	method: string;
	playsAt: string;
	studentId: string;
	birthDate: string;
	phone: string;
	address: string;
	guardian: string;
	notes: string;
	studyStartDate: string;
	attendanceFrom: string;
	active: boolean;
	msa: number;
	hymns: number;
	practice: string;
	next: string;
	theoryLesson: string;
	theoryPage: string;
	theoryDate: string;
	theoryPassed: boolean;
	practicePage: string;
	practiceDate: string;
	practicePassed: boolean;
	methodProgress: number;
	approvedHymns?: number[];
	photo?: string;
	role?: string;
	exams: { id: string; module: string; date: string; passed: boolean }[];
};
export type Entry = { studentId: string; present: boolean; theory: string; practice: string; theoryPassed: boolean; practicePassed: boolean; hymn: string; voice: string };
export type Lesson = { id: string; date: string; title: string; entries: Entry[] };
export type Meeting = { id: string; date: string; time: string; type: string; location: string };
export type Instrument = { name: string; family: string; need: number };
export type Workspace = { students: Student[]; lessons: Lesson[]; meetings: Meeting[]; instruments: Instrument[] };

export const studyMethods = [
	'Schmoll',
	'Beyer',
	'Czerny',
	'Hanon',
	'Método próprio',
	'N. Laoureux',
	'Método CCB',
	'H. Sitt',
	'Método Facilitado (Ed. Britten)',
	'Beginning Strings',
	'Berta Volmer',
	'A Tune a Day (C.P. Herfurth)',
	'Dotzauer',
	'Parès',
	'Galli',
	'Método Prático (Almeida Dias)',
	'Rubank (Elementary / Intermediate)',
	'Giampieri',
	'Weissenborn',
	'Domingos Pecci',
	'Galper',
	'Nabor Pires Camargo',
	'Amadeu Russo',
	'Robert W. Getchell (Practical Studies)',
	'Método Prático para Trompa',
	'Método Simplificado de Aprendizagem Musical (MSA)',
];
export const playsAtOptions = ['Ainda não toca', 'RJM', 'Cultos', 'Ensaio regional', 'Oficialização'];

export function blankStudent(partial: Partial<Student> & { id: string; name: string; instrument: string }): Student {
	return {
		official: false, baptized: false, method: 'Schmoll', playsAt: 'Ainda não toca', studentId: '',
		birthDate: '', phone: '', address: '', guardian: '', notes: '',
		studyStartDate: '', attendanceFrom: '', active: true,
		msa: 0, hymns: 0, practice: 'Lição 1', next: 'Iniciar a fase 1 do MSA',
		theoryLesson: 'Fase 1', theoryPage: '', theoryDate: '', theoryPassed: false,
		practicePage: '', practiceDate: '', practicePassed: false,
		methodProgress: 0, exams: [],
		...partial,
	};
}

/**
 * Frequência calculada dinamicamente a partir dos registros de aulas,
 * considerando apenas as aulas a partir da data definida em "Presença conta a partir de".
 */
export function computeAttendance(student: Student, lessons: Lesson[]) {
	const from = student.attendanceFrom;
	const relevant = lessons
		.filter(l => !from || l.date >= from)
		.sort((a, b) => a.date.localeCompare(b.date));
	const history = relevant.map(l => ({ date: l.date, present: l.entries.find(e => e.studentId === student.id)?.present ?? false }));
	const total = history.length;
	const present = history.filter(h => h.present).length;
	const percent = total ? Math.round((present / total) * 100) : 0;
	return { percent, present, total, history };
}

export const initialWorkspace: Workspace = {
	students: [],
	lessons: [
		{ id: 'l1', date: '2026-10-06', title: 'Aula de música', entries: [] },
		{ id: 'l2', date: '2026-10-01', title: 'Aula de música', entries: [] },
		{ id: 'l3', date: '2026-09-29', title: 'Aula de música', entries: [] },
		{ id: 'l4', date: '2026-09-22', title: 'Aula de música', entries: [] },
	],
	meetings: [
		{ id: 'm1', date: '2026-10-13', time: '19:30', type: 'Aula', location: 'Comum Luz da Esperança' },
		{ id: 'm2', date: '2026-10-17', time: '18:00', type: 'Ensaio local', location: 'Comum Luz da Esperança' },
		{ id: 'm3', date: '2026-10-20', time: '19:30', type: 'Aula', location: 'Comum Luz da Esperança' },
		{ id: 'm4', date: '2026-10-24', time: '17:00', type: 'Ensaio regional', location: 'Central da região' },
	],
	instruments: [
		{ name: 'Violino', family: 'Cordas', need: 2 }, { name: 'Viola', family: 'Cordas', need: 1 }, { name: 'Violoncelo', family: 'Cordas', need: 1 },
		{ name: 'Flauta transversal', family: 'Madeiras', need: 1 }, { name: 'Clarinete', family: 'Madeiras', need: 1 }, { name: 'Saxofone alto', family: 'Madeiras', need: 1 },
		{ name: 'Trompete', family: 'Metais', need: 1 }, { name: 'Trombone', family: 'Metais', need: 1 }, { name: 'Órgão', family: 'Teclas', need: 1 },
	],
};

export const families = ['Cordas', 'Madeiras', 'Metais', 'Teclas'];
export const dateLabel = (date: string, options: Intl.DateTimeFormatOptions = {}) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...options }).format(new Date(date + 'T12:00:00Z'));
export const initials = (name: string) => name.split(' ').slice(0, 2).map(n => n[0]).join('');
