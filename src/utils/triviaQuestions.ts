import type { TriviaQuestion } from '@/types';

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: '1',
    question: '¿Cuál es la capital de Francia?',
    options: ['París', 'Lyon', 'Marsella', 'Toulouse'],
    correct_answer: 0,
    category: 'cultura',
  },
  {
    id: '2',
    question: '¿En qué año se fundó la UNESCO?',
    options: ['1945', '1948', '1952', '1955'],
    correct_answer: 1,
    category: 'historia',
  },
  {
    id: '3',
    question: '¿Cuál es el planeta más grande del sistema solar?',
    options: ['Saturno', 'Júpiter', 'Neptuno', 'Urano'],
    correct_answer: 1,
    category: 'ciencia',
  },
  {
    id: '4',
    question: '¿Quién dirigió "Pulp Fiction"?',
    options: ['Martin Scorsese', 'Quentin Tarantino', 'David Fincher', 'Christopher Nolan'],
    correct_answer: 1,
    category: 'entretenimiento',
  },
  {
    id: '5',
    question: '¿En qué país se originó el kárate?',
    options: ['Tailandia', 'Japón', 'China', 'Corea del Sur'],
    correct_answer: 1,
    category: 'deportes',
  },
  {
    id: '6',
    question: '¿Cuál es el elemento químico más abundante en el universo?',
    options: ['Oxígeno', 'Helio', 'Hidrógeno', 'Carbono'],
    correct_answer: 2,
    category: 'ciencia',
  },
  {
    id: '7',
    question: '¿Cuántos colores tiene el arcoíris?',
    options: ['5', '6', '7', '8'],
    correct_answer: 2,
    category: 'ciencia',
  },
  {
    id: '8',
    question: '¿Quién escribió "Don Quijote"?',
    options: ['Miguel de Cervantes', 'Garcilaso de la Vega', 'Lope de Vega', 'Góngora'],
    correct_answer: 0,
    category: 'cultura',
  },
  {
    id: '9',
    question: '¿En qué año terminó la Segunda Guerra Mundial?',
    options: ['1943', '1944', '1945', '1946'],
    correct_answer: 2,
    category: 'historia',
  },
  {
    id: '10',
    question: '¿Cuál es el país más pequeño del mundo?',
    options: ['Mónaco', 'Liechtenstein', 'Ciudad del Vaticano', 'San Marino'],
    correct_answer: 2,
    category: 'cultura',
  },
];
