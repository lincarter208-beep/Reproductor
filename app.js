"use strict";
/* TMDB SOLAMENTE PARA METADATOS. NO BUSCA NI PROPORCIONA VIDEOS. */
const TMDB_API_KEY="686e8f50b2135e3c32f670ec018df888";
const TMDB_API_URL="https://api.themoviedb.org/3";
const TMDB_IMAGE_URL="https://image.tmdb.org/t/p/";
const banners=[1301421,1137888,76617,74185,1575337,476292];

/* MODOS: mp4_manual, iframe_manual, serie_manual y serie.
   Los antiguos iframe_id se convierten en iframe_manual sin URL.
   Agrega tú el enlace en url para habilitar la reproducción. */
const contenido=[

{id:279246,type:"serie",modo:"serie",title:"La emperatriz divorciada",command:"go:s46",se:1,ep:1},
{id:90462,type:"serie",modo:"serie",title:"Chucky",command:"go:s45",se:1,ep:1},
{id:290232,type:"serie",modo:"serie",title:"No tengo miedo",command:"go:s41",se:1,ep:1},
{id:153312,type:"serie",modo:"serie",title:"Rey de Tulsa",command:"go:s38",se:1,ep:1},
{id:273240,type:"serie",modo:"serie",title:"Fuera del campus",command:"go:s37",se:1,ep:1},
{id:220102,type:"serie",modo:"serie",title:"Spider-Noir (2026)",command:"go:s20",se:1,ep:1},
{id:88040,type:"serie",modo:"serie",title:"Given",command:"go:s18",se:1,ep:1},
{id:16830,type:"serie",modo:"serie",title:"Hellsing T1",command:"go:s17",se:1,ep:1},
{
  id: 0,
  type: "serie",
  modo: "serie_manual",
  title: "Toy Story Toons",
  command: "go:s14",
  se: 1,
  ep: 1,
  poster: "https://img.betaseries.com/Fq1o7m8vc8A3MkK0BKuG3DMwbkk=/600x900/smart/https%3A%2F%2Fpictures.betaseries.com%2Ffonds%2Fposter%2F0d8b5450d094a7c1adf14ba44a0a4790.jpg",
  backdrop: "",
  overview: "Colección de cortos animados que siguen las divertidas aventuras de Woody, Buzz y los demás juguetes."
},
{
  id: 0,
  type: "serie",
  modo: "serie_manual",
  title: "Spike Up",
  command: "go:s10",
  se: 1,
  ep: 1,
  poster: "https://i.ibb.co/FkfYx0bc/Poster-lin-upi.png",
  backdrop: "",
  overview: "Serie de temática deportiva."
},
{id:119051,type:"serie",modo:"serie",title:"Merlina (T1)",command:"go:s5",se:1,ep:1},
{
  id: 0,
  type: "serie",
  modo: "serie_manual",
  title: "Dross (Historias)",
  command: "go:s4",
  se: 1,
  ep: 1,
  poster: "https://i.ibb.co/v45VgM4f/126-sin-t-tulo-20260510130202.jpg",
  backdrop: "",
  overview: "Colección de historias de terror, misterio y sucesos perturbadores narrados por Dross."
},
{id:94954,type:"serie",modo:"serie",title:"Hazbin Hotel (T2)",command:"go:s3",se:1,ep:1},
{
  id: 0,
  type: "serie",
  modo: "serie_manual",
  title: "Hazbin Hotel",
  command: "go:s2",
  se: 1,
  ep: 1,
  poster: "https://i.ibb.co/67Cs3jqs/images-14.jpg",
  backdrop: "",
  overview: "La princesa del Infierno intenta rehabilitar a los demonios para ofrecerles una oportunidad de redención."
},
{id:69346,type:"serie",modo:"serie",title:"Youjo Senki",command:"go:s44",se:1,ep:1},
{id:95557,type:"serie",modo:"serie",title:"INVENCIBLE",command:"go:s43",se:1,ep:1},
{id:278113,type:"serie",modo:"serie",title:"Tierra de oro",command:"go:s42",se:1,ep:1},
{id:327787,type:"serie",modo:"serie",title:"Salcedo, cuero y boogaloo",command:"go:s36",se:1,ep:1},
{id:255760,type:"serie",modo:"serie",title:"Kevin",command:"go:s35",se:1,ep:1},
{id:228277,type:"serie",modo:"serie",title:"A través del armario",command:"go:s22",se:1,ep:1},
{id:198004,type:"serie",modo:"serie",title:"King the Land",command:"go:s19",se:1,ep:1},
{id:229544,type:"serie",modo:"serie",title:"Among Us",command:"go:s16",se:1,ep:1},
{id:293010,type:"serie",modo:"serie",title:"Let's Play",command:"go:s15",se:1,ep:1},
{id:301944,type:"serie",modo:"serie",title:"Marriagetoxin",command:"go:s13",se:1,ep:1},
{id:258901,type:"serie",modo:"serie",title:"SANDA",command:"go:s12",se:1,ep:1},
{id:95479,type:"serie",modo:"serie",title:"Jujutsu Kaisen",command:"go:s11",se:1,ep:1},
{id:321338,type:"serie",modo:"serie",title:"Entre padre e hijo",command:"go:s9",se:1,ep:1},
{id:200875,type:"serie",modo:"serie",title:"It: bienvenidos a Derry",command:"go:s8",se:1,ep:1},
{id:67431,type:"serie",modo:"serie",title:"Mónica y sus amigos",command:"go:s7",se:1,ep:1},
{id:74185,type:"serie",modo:"serie",title:"Girls' Last Tour",command:"go:s1",se:1,ep:1},

{id:610150,type:"movie",modo:"mp4_manual",title:"Dragon Ball Super: Super Hero",url:"https://1a-1791.com/video/fwe2/43/s8/2/m/c/v/o/mcvoy.aaa.mp4"},
{id:378064,type:"movie",modo:"iframe_manual",title:"A Silent Voice",url:"https://mega.nz/embed/2Ncl0DIb#OVuJ2sFNVRUqp3ovVx3FOCTJ1lAi_iMVCE9oVgK2u0I"},
{id:1318621,type:"movie",modo:"iframe_manual",title:"Los Descendientes: viaje al mundo oscuro",url:"https://moviedays.lat/e/movie?tmdb=1318621&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:454639,type:"movie",modo:"iframe_manual",title:"He-Man y los Masters del Universo",url:"https://moviedays.lat/e/movie?tmdb=454639&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:969681,type:"movie",modo:"mp4_manual",title:"Spider-Man: Brand New Day",url:"https://hugh.cdn.rumble.cloud/video/fww1/1b/s8/2/c/D/T/L/cDTLA.aaa.mp4"},
{id:1363123,type:"movie",modo:"mp4_manual",title:"Plan en familia 2",url:"https://1a-1791.com/video/fww1/bf/s8/2/g/W/6/B/gW6Bz.aaa.mp4"},
{id:1029575,type:"movie",modo:"mp4_manual",title:"Plan en familia",url:"https://1a-1791.com/video/fww1/67/s8/2/O/T/J/D/OTJDz.aaa.mp4"},
{id:533535,type:"movie",modo:"mp4_manual",title:"Deadpool y Lobezno",url:"https://1a-1791.com/video/s8/2/k/V/o/5/kVo5s.aaa.mp4"},
{id:10607,type:"movie",modo:"iframe_manual",title:"Los Colegas del Barrio",url:"https://moviedays.lat/e/movie?tmdb=10607&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:372058,type:"movie",modo:"iframe_manual",title:"Your name",url:"https://moviedays.lat/e/movie?tmdb=372058&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:335797,type:"movie",modo:"iframe_manual",title:"¡Canta!",url:"https://moviedays.lat/e/movie?tmdb=335797&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:438695,type:"movie",modo:"iframe_manual",title:"¡Canta! 2",url:"https://moviedays.lat/e/movie?tmdb=438695&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:791373,type:"movie",modo:"mp4_manual",title:"La Liga de la Justicia de Zack Snyder",url:"https://1a-1791.com/video/s8/2/d/A/O/E/dAOEt.aaa.mp4"},
{id:669671,type:"movie",modo:"mp4_manual",title:"Fauces de la noche",url:"https://hugh.cdn.rumble.cloud/video/fww1/04/s8/2/E/x/T/O/ExTOz.aaa.mp4"},
{id:132232,type:"movie",modo:"mp4_manual",title:"Mama",url:"https://1a-1791.com/video/s8/2/5/1/v/M/51vMr.aaa.mp4"},
{id:799766,type:"movie",modo:"mp4_manual",title:"Better Man: La historia de Robbie Williams",url:"https://hugh.cdn.rumble.cloud/video/fwe2/b4/s8/2/u/E/s/o/uEsoA.aaa.mp4"},
{id:1083381,type:"movie",modo:"mp4_manual",title:"Backrooms",url:"https://hugh.cdn.rumble.cloud/video/fww1/3e/s8/2/W/2/0/x/W20xA.aaa.mp4"},
{id:11358,type:"movie",modo:"iframe_manual",title:"Pisando fuerte",url:"https://moviedays.lat/e/movie?tmdb=11358&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:62177,type:"movie",modo:"iframe_manual",title:"Brave (Indomable)",url:"https://moviedays.lat/e/movie?tmdb=62177&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1318413,type:"movie",modo:"iframe_manual",title:"Tiempo de victoria",url:"https://moviedays.lat/e/movie?tmdb=1318413&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:9766,type:"movie",modo:"iframe_manual",title:"La vida en juego",url:"https://moviedays.lat/e/movie?tmdb=9766&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:650,type:"movie",modo:"iframe_manual",title:"Los chicos del barrio",url:"https://moviedays.lat/e/movie?tmdb=650&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1081003,type:"movie",modo:"iframe_manual",title:"Supergirl",url:"https://moviedays.lat/e/movie?tmdb=1081003&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:38322,type:"movie",modo:"mp4_manual",title:"Esta abuela es mi padre",url:"https://hugh.cdn.rumble.cloud/video/fwe2/29/s8/2/h/U/w/u/hUwux.aaa.mp4"},
{id:11565,type:"movie",modo:"mp4_manual",title:"Esta abuela es un peligro 2",url:"https://1a-1791.com/video/fwe1/7f/s8/2/9/a/S/r/9aSrx.aaa.mp4"},
{id:9600,type:"movie",modo:"mp4_manual",title:"Esta abuela es un peligro",url:"https://1a-1791.com/video/fwe2/be/s8/2/k/h/L/r/khLrx.aaa.mp4"},
{id:11249,type:"movie",modo:"iframe_manual",title:"La semilla de Chucky",url:"https://moviedays.lat/e/movie?tmdb=11249&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:393345,type:"movie",modo:"iframe_manual",title:"El culto de Chucky",url:"https://moviedays.lat/e/movie?tmdb=393345&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:167032,type:"movie",modo:"iframe_manual",title:"La maldición de Chucky",url:"https://moviedays.lat/e/movie?tmdb=167032&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:11317,type:"movie",modo:"iframe_manual",title:"Mi chica 2",url:"https://ok.ru/videoembed/9501958933115"},
{id:4032,type:"movie",modo:"iframe_manual",title:"Mi chica",url:"https://ok.ru/videoembed/7987740805876"},
{id:1314481,type:"movie",modo:"iframe_manual",title:"El diablo viste de Prada 2",url:"https://moviedays.lat/e/movie?tmdb=1314481&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:350,type:"movie",modo:"iframe_manual",title:"El diablo viste de Prada",url:"https://moviedays.lat/e/movie?tmdb=350&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:12556,type:"movie",modo:"mp4_manual",title:"Los fantasmas de mis exnovias",url:"https://hugh.cdn.rumble.cloud/video/fwe2/a7/s8/2/g/X/p/l/gXplB.aaa.mp4"},
{id:862,type:"movie",modo:"iframe_manual",title:"Toy Story",url:"https://moviedays.lat/e/movie?tmdb=862&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:863,type:"movie",modo:"iframe_manual",title:"Toy Story 2: Los juguetes vuelven a la carga",url:"https://moviedays.lat/e/movie?tmdb=863&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:10193,type:"movie",modo:"iframe_manual",title:"Toy Story 3",url:"https://moviedays.lat/e/movie?tmdb=10193&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:301528,type:"movie",modo:"iframe_manual",title:"Toy Story 4",url:"https://moviedays.lat/e/movie?tmdb=301528&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1056719,type:"movie",modo:"iframe_manual",title:"Terror Firma",url:"https://moviedays.lat/e/movie?tmdb=1056719&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:242,type:"movie",modo:"iframe_manual",title:"El padrino III",url:"https://moviedays.lat/e/movie?tmdb=242&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:240,type:"movie",modo:"iframe_manual",title:"El padrino II",url:"https://moviedays.lat/e/movie?tmdb=240&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:238,type:"movie",modo:"iframe_manual",title:"El padrino",url:"https://moviedays.lat/e/movie?tmdb=238&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:38575,type:"movie",modo:"mp4_manual",title:"Karate Kid",url:"https://hugh.cdn.rumble.cloud/video/fwe2/b2/s8/2/m/z/O/h/mzOhB.aaa.mp4"},
{id:1333100,type:"movie",modo:"mp4_manual",title:"Attack on Titan: THE LAST ATTACK",url:"https://hugh.cdn.rumble.cloud/video/fwe2/6f/s8/2/k/b/Q/h/kbQhB.aaa.mp4"},
{id:1397385,type:"movie",modo:"iframe_manual",title:"Hermanito",url:"https://moviedays.lat/e/movie?tmdb=1397385&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1084242,type:"movie",modo:"iframe_manual",title:"Zootrópolis 2",url:"https://moviedays.lat/e/movie?tmdb=1084242&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:525554,type:"movie",modo:"mp4_manual",title:"Lukas",url:"https://hugh.cdn.rumble.cloud/video/fwe2/bc/s8/2/u/D/m/l/uDmlB.aaa.mp4"},
{id:7364,type:"movie",modo:"mp4_manual",title:"Sahara",url:"https://hugh.cdn.rumble.cloud/video/fww1/8a/s8/2/G/i/m/l/GimlB.aaa.mp4"},
{id:756999,type:"movie",modo:"mp4_manual",title:"Black Phone",url:"https://1a-1791.com/video/fwe1/73/s8/2/r/m/3/v/rm3vw.aaa.mp4"},
{id:75174,type:"movie",modo:"iframe_manual",title:"Infierno blanco",url:"https://moviedays.lat/e/movie?tmdb=75174&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:10715,type:"movie",modo:"iframe_manual",title:"Looney Tunes: De nuevo en acción",url:"https://moviedays.lat/e/movie?tmdb=10715&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546&se=1&ep=1"},
{id:458156,type:"movie",modo:"iframe_manual",title:"John Wick: Capítulo 3 - Parabellum",url:"https://moviedays.lat/e/movie?tmdb=458156&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546&se=1&ep=1"},
{id:956,type:"movie",modo:"iframe_manual",title:"Misión imposible III",url: "https://moviedays.lat/e/movie?tmdb=956&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1315772,type:"movie",modo:"iframe_manual",title:"Minions & Monsters",url: "https://moviedays.lat/e/movie?tmdb=1315772&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:277834,type:"movie",modo:"iframe_manual",title:"Vaiana",url: "https://moviedays.lat/e/movie?tmdb=277834&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1108427,type:"movie",modo:"iframe_manual",title:"Vaiana",url: "https://moviedays.lat/e/movie?tmdb=1108427&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1084244,type:"movie",modo:"iframe_manual",title:"Toy Story 5",url: "https://moviedays.lat/e/movie?tmdb=1084244&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:475557,type:"movie",modo:"iframe_manual",title:"Joker",url: "https://moviedays.lat/e/movie?tmdb=475557&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:11932,type:"movie",modo:"iframe_manual",title:"La novia de Chucky",url: "https://moviedays.lat/e/movie?tmdb=11932&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1243341,type:"movie",modo:"mp4_manual",title:"Z-O-M-B-I-E-S 4: Un verano entre vampiros",url:"https://1a-1791.com/video/fww1/c4/s8/2/Q/O/v/1/QOv1y.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/ozfvKsZcOWj50b7hdC58ifHEebv.jpg"},
{id:346648,type:"movie",modo:"mp4_manual",title:"Paddington 2",url:"https://hugh.cdn.rumble.cloud/video/fwe2/11/s8/2/Q/U/K/h/QUKhB.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/r6Vg1xxFqaORvw4GuOLnxQAeVhV.jpg"},
{id:116149,type:"movie",modo:"mp4_manual",title:"Paddington",url:"https://hugh.cdn.rumble.cloud/video/fwe2/8b/s8/2/u/Q/K/h/uQKhB.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/mJypxc7GFS98v4GvlS6Z8EcXc9F.jpg"},
{id:1301421,type:"movie",modo:"iframe_manual",title:"Las ovejas detectives",poster:"https://image.tmdb.org/t/p/original/3RpiAGjwlV517P3L378QzEVFBP4.jpg",backdrop:"https://image.tmdb.org/t/p/original/zuOlZz3EPebMjN2H98zHV7NXDUi.jpg",url:"https://moviedays.lat/e/movie?tmdb=1301421&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546&se=1&ep=1"},
{id:1228246,type:"movie",modo:"iframe_manual",title:"Five Nights at Freddy's 2",url: "https://moviedays.lat/e/movie?tmdb=1228246&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:507089,type:"movie",modo:"iframe_manual",title:"Five Nights at Freddy's",url: "https://moviedays.lat/e/movie?tmdb=507089&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:7214,type:"movie",modo:"iframe_manual",title:"Coach Carter",url: "https://moviedays.lat/e/movie?tmdb=7214&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:83533,type:"movie",modo:"iframe_manual",title:"Avatar: Fuego y ceniza",url: "https://moviedays.lat/e/movie?tmdb=83533&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1224993,type:"movie",modo:"iframe_manual",title:"Dark Nuns",url: "https://moviedays.lat/e/movie?tmdb=1224993&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:7485,type:"movie",modo:"iframe_manual",title:"Shooter: El tirador",url: "https://moviedays.lat/e/movie?tmdb=7485&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:76338,type:"movie",modo:"iframe_manual",title:"Thor: el mundo oscuro",url: "https://moviedays.lat/e/movie?tmdb=76338&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1159559,type:"movie",modo:"mp4_manual",title:"Scary Movie 7",url:"https://1a-1791.com/video/fwe2/36/s8/2/e/d/g/9/edg9z.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/pzTWiK0D0dHvMq8LHfW8NH2MCC2.jpg"},
{id:1273221,type:"movie",modo:"mp4_manual",title:"Scary Movie: Terroríficamente Incorrecta",url:"https://hugh.cdn.rumble.cloud/video/fww1/9f/s8/2/e/L/a/u/eLauA.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/qhGf7btEU9hcGz3A0lneNptJKL7.jpg"},
{id:11596,type:"movie",modo:"iframe_manual",title:"La nueva pesadilla de Wes Craven",url: "https://moviedays.lat/e/movie?tmdb=11596&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:955555,type:"movie",modo:"iframe_manual",title:"Fuerza Bruta: Sin salida",url: "https://moviedays.lat/e/movie?tmdb=955555&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:928773,type:"movie",modo:"iframe_manual",title:"Susurro (Whisper)",url: "https://moviedays.lat/e/movie?tmdb=928773&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:838240,type:"movie",modo:"iframe_manual",title:"Robot Dreams",url: "https://moviedays.lat/e/movie?tmdb=838240&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1297842,type:"movie",modo:"iframe_manual",title:"GOAT: Como cabras",url: "https://moviedays.lat/e/movie?tmdb=1297842&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:980431,type:"movie",modo:"iframe_manual",title:"Avatar Aang: El último maestro del aire",url: "https://moviedays.lat/e/movie?tmdb=980431&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:14164,type:"movie",modo:"iframe_manual",title:"Dragonball Evolution",url: "https://moviedays.lat/e/movie?tmdb=14164&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1318447,type:"movie",modo:"iframe_manual",title:"Depredador dominante",url: "https://moviedays.lat/e/movie?tmdb=1318447&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:480042,type:"movie",modo:"iframe_manual",title:"Plan de Escape 3",url: "https://moviedays.lat/e/movie?tmdb=480042&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:440471,type:"movie",modo:"iframe_manual",title:"Plan de escape 2: Hades",url: "https://moviedays.lat/e/movie?tmdb=440471&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:107846,type:"movie",modo:"iframe_manual",title:"Plan de escape",url: "https://moviedays.lat/e/movie?tmdb=107846&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:141052,type:"movie",modo:"iframe_manual",title:"Liga de la Justicia",url: "https://moviedays.lat/e/movie?tmdb=141052&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1519168,type:"movie",modo:"mp4_manual",title:"El bufón 2",url:"https://hugh.cdn.rumble.cloud/video/fww1/4a/s8/2/4/j/Y/k/4jYkB.aaa.mp4",poster:"https://media.themoviedb.org/t/p/w220_and_h330_face/tAbqhMUu5cgr1ChnBzmtqSHDfUB.jpg"},
{id:1226863,type:"movie",modo:"mp4_manual",title:"Super Mario Galaxy la película",url:"https://1a-1791.com/video/fwe2/ee/s8/2/M/N/R/b/MNRbA.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/79EVB4qhyfrdlMgT8GIRAikdzsQ.jpg"},
{id:1241982,type:"movie",modo:"mp4_manual",title:"Moana 2",url:"https://1a-1791.com/video/fww1/bc/s8/2/p/I/A/U/pIAUy.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/bit1B5F7IQydiWqdwAAD8f9TkXs.jpg"},
{id:1526650,type:"movie",modo:"iframe_manual",title:"El muñeco de arcilla",url: "https://moviedays.lat/e/movie?tmdb=1526650&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1290821,type:"movie",modo:"iframe_manual",title:"Shelter: El Protector",url: "https://moviedays.lat/e/movie?tmdb=1290821&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1007757,type:"movie",modo:"mp4_manual",title:"Intercambiados",url:"https://hugh.cdn.rumble.cloud/video/fww1/a4/s8/2/e/N/-/j/eN-jA.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/i89vUDwNhAEWUZSFYITSiv1RIbK.jpg"},
{id:16996,type:"movie",modo:"mp4_manual",title:"17 otra vez",url:"https://hugh.cdn.rumble.cloud/video/fwe2/d8/s8/2/c/Q/Z/h/cQZhB.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/aeY39uBOmk603RbuJ0KcB6Rr1wf.jpg"},
{id:329996,type:"movie",modo:"mp4_manual",title:"Dumbo",url:"https://1a-1791.com/video/fwe2/d3/s8/2/H/M/9/-/HM9-v.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/tLbijKcpZfFRgKTNs1HBWFrEGqp.jpg"},
{id:63,type:"movie",modo:"iframe_manual",title:"12 monos",url: "https://moviedays.lat/e/movie?tmdb=63&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1071585,type:"movie",modo:"mp4_manual",title:"M3GAN 2.0",url:"https://hugh.cdn.rumble.cloud/video/fww1/59/s8/2/M/a/j/3/Maj3y.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/zgsdwQ6XciR0IzgeRXyKzVhzVzP.jpg"},
{id:35,type:"movie",modo:"iframe_manual",title:"Los Simpson: La película",url: "https://moviedays.lat/e/movie?tmdb=35&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:11,type:"movie",modo:"iframe_manual",title:"La guerra de las galaxias",url: "https://moviedays.lat/e/movie?tmdb=11&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:12,type:"movie",modo:"iframe_manual",title:"Buscando a Nemo",url: "https://moviedays.lat/e/movie?tmdb=12&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1136867,type:"movie",modo:"mp4_manual",title:"Materialistas",url:"https://hugh.cdn.rumble.cloud/video/fww1/be/s8/2/g/f/v/a/gfvaz.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/u15ytqp6QmHymVVw1xxdodZ5N02.jpg"},
{id:74,type:"movie",modo:"iframe_manual",title:"La guerra de los mundos",poster:"https://image.tmdb.org/t/p/original/qlgvS2InG3oU8GixavRq3t3A9H7.jpg",url:"https://vimeos.net/embed-wbpkemys4prm.html"},
{id:1061474,type:"movie",modo:"mp4_manual",title:"Superman",url:"https://1a-1791.com/video/fww1/9f/s8/2/g/j/f/a/gjfaz.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/fvUJb08yatV2b3NUSwuYdQKYoFd.jpg"},
{id:936075,type:"movie",modo:"mp4_manual",title:"Michael",url:"https://hugh.cdn.rumble.cloud/video/fwe2/25/s8/2/w/C/I/i/wCIiA.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/2uK36ujoDXOfNiJ5Yp3raVprB51.jpg"},
{id:394661,type:"movie",modo:"mp4_manual",title:"El sacrificio",url:"https://hugh.cdn.rumble.cloud/video/fww1/b8/s8/2/s/f/E/k/sfEkB.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/eVrlNY7SbWmTslaRlJvo3sMsZm4.jpg"},
{id:10895,type:"movie",modo:"mp4_manual",title:"Pinocho",url:"https://hugh.cdn.rumble.cloud/video/fwe2/ce/s8/2/E/0/D/k/E0DkB.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/sAluF7lNc4Mv3qxx1mmOgsfbr0C.jpg"},
{id:299534,type:"movie",modo:"iframe_manual",title:"Vengadores: Endgame",url: "https://moviedays.lat/e/movie?tmdb=299534&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:976573,type:"movie",modo:"mp4_manual",title:"Elemental",url:"https://hugh.cdn.rumble.cloud/video/fww1/4a/s8/2/i/h/e/t/ihetA.aaa.mp4",poster:"https://image.tmdb.org/t/p/original/d79DeKDCgFOM23O8Dr6MELZVooY.jpg"},
{id:1292695,type:"movie",modo:"iframe_manual",title:"Te van a matar",url: "https://moviedays.lat/e/movie?tmdb=1292695&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},
{id:1575337,type:"movie",modo:"mp4_manual",title:"Película MP4",url:"https://hugh.cdn.rumble.cloud/video/fwe2/2b/s8/2/w/A/0/j/wA0jB.aaa.mp4"},
{id:476292,type:"movie",modo:"iframe_manual",title:"Maquia, una historia de amor inmortal",poster:"https://media.themoviedb.org/t/p/w220_and_h330_face/hUJvmSl8EOFAYgXO1VfwNoQPRLX.jpg",backdrop:"https://media.themoviedb.org/t/p/w500_and_h282_face/5nkKy7eEDsXqsxFLJy3GxZhE90J.jpg",overview:"Descripción de mi película.",url:"https://mega.nz/embed/xqR1WZIA#UX75105hsp4raRrdQcg__TzHA-FjRet1fCex9hWZH6E"},
{id:550,type:"movie",modo:"iframe_manual",title:"El club de la lucha",url: "https://moviedays.lat/e/movie?tmdb=550&view_key=md_view_7dd1deab794b5c91dd5d92af6ab83f9a7abfc04bb1da6546"},

{id:1396,type:"serie",modo:"serie",title:"Serie 1396",command:"go:s50",se:1,ep:1},
{id:76617,type:"movie",modo:"mp4_manual",title:"La masacre de Texas 3D",url:"https://hugh.cdn.rumble.cloud/video/fwe2/8b/s8/2/e/L/B/h/eLBhB.aaa.mp4",backdrop:"https://media.themoviedb.org/t/p/w1000_and_h563_face/vTQ6fbyampB4lPwqIWRrsdBBxO0.jpg"}
];

let encontrados=[],seccion="movie",actual=null,busqueda="",reproductor=null,numeroCarga=0,playerAbierto=false,numeroBusqueda=0;

let listaActual=[];
let indiceCarga=0;
let cargandoMas=false;
let observadorCatalogo=null;
const cacheTMDB=new Map(),$=id=>document.getElementById(id);
// MEZCLAR CONTENIDO ALEATORIAMENTE
function mezclarContenido(lista){
 const copia=[...lista];
 for(let i=copia.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copia[i],copia[j]]=[copia[j],copia[i]];
 }
 return copia;
}

const API_BASE = "https://lin-admin-api.lincarter208.workers.dev";

let contenidoAdicional = [];
let contenidoRotado = [];

function normalizarTexto(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizarItem(origen) {
  if (!origen || typeof origen !== "object") return null;
  const item = { ...origen };
  item.title = String(item.title || item.titulo || item.nombre || "").trim();
  item.type = String(item.type || item.tipo || item.content_type || "").toLowerCase();
  if (["tv", "serie", "series", "show"].includes(item.type)) item.type = "serie";
  else if (["movie", "pelicula", "película", "film"].includes(item.type)) item.type = "movie";
  if (!item.type) item.type = item.temporadas || item.command ? "serie" : "movie";
  item.modo = item.modo || item.mode || (item.type === "serie" ? "serie" : "iframe_manual");
  if (item.id === undefined || item.id === null || item.id === "") item.id = 0;
  return item.title ? item : null;
}

function claveUnica(item) {
  const tipo = item.type || "movie";
  const id = String(item.id ?? "").trim();
  if (id && id !== "0") return tipo + ":id:" + id;
  const adminId = String(item.adminId || item.admin_id || item.uuid || "").trim();
  if (adminId) return tipo + ":admin:" + adminId;
  return tipo + ":titulo:" + normalizarTexto(item.title || item.titulo || item.nombre);
}

function unificarContenido(lista) {
  const mapa = new Map();
  for (const bruto of (Array.isArray(lista) ? lista : [])) {
    const item = normalizarItem(bruto);
    if (!item) continue;
    const key = claveUnica(item);
    const anterior = mapa.get(key);
    if (!anterior) {
      mapa.set(key, item);
      continue;
    }
    // Los campos vacíos de una fuente nueva nunca borran datos útiles existentes.
    const combinado = { ...anterior };
    for (const [campo, valor] of Object.entries(item)) {
      if (valor !== undefined && valor !== null && valor !== "") combinado[campo] = valor;
    }
    mapa.set(key, combinado);
  }
  return [...mapa.values()];
}

function reconstruirCatalogo() {
  contenidoRotado = mezclarContenido(
    unificarContenido([...contenido, ...contenidoAdicional])
  );
}
reconstruirCatalogo();

async function cargarCatalogoAdicional() {
  try {
    const respuesta = await fetch(API_BASE + "/api/catalogo", {
      cache: "no-store"
    });

    if (!respuesta.ok) {
      throw new Error("Error HTTP " + respuesta.status);
    }

    const datos = await respuesta.json();

    // El Worker devuelve { ok: true, catalogo: [...] }
    const listaAPI = Array.isArray(datos.catalogo)
      ? datos.catalogo
      : Array.isArray(datos.data) ? datos.data
      : Array.isArray(datos.contenido) ? datos.contenido
      : [];

    contenidoAdicional = listaAPI
      .map(normalizarItem)
      .filter(Boolean);

    reconstruirCatalogo();

    console.log(
      "Catálogo del administrador cargado:",
      contenidoAdicional.length,
      contenidoAdicional
    );

  } catch (error) {
    console.error("Error conectando con el Worker:", error);

    contenidoAdicional = [];
    reconstruirCatalogo();
  }
}

const bannersRotados=mezclarContenido(banners);
function imagenFallback(){return "data:image/svg+xml;charset=UTF-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><rect width="100%" height="100%" fill="#182231"></rect><text x="50%" y="50%" fill="#8794a8" font-size="20" text-anchor="middle">L!N MOVIES</text></svg>');}
function imagen(url){
 return typeof url==="string"&&/^https?:\/\//i.test(url)?url:imagenFallback();
}
function urlValida(url){try{const u=new URL(url);return u.protocol==="https:"||u.protocol==="http:";}catch(e){return false;}}
function rutaImagen(path,size="w500"){
 if(!path)return "";
 return /^https?:\/\//i.test(path)?path:TMDB_IMAGE_URL+size+path;
}
async function consultarTMDB(item){
 if(!/^\d+$/.test(String(item.id)))return null;
 const kind=item.type==="serie"?"tv":"movie",key=kind+":"+item.id;
 if(cacheTMDB.has(key))return cacheTMDB.get(key);
 const request=(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{const response=await fetch(TMDB_API_URL+"/"+kind+"/"+item.id+"?api_key="+encodeURIComponent(TMDB_API_KEY)+"&language=es-ES",{signal:controller.signal,headers:{Accept:"application/json"}});
   if(!response.ok)throw new Error("TMDB HTTP "+response.status);const data=await response.json();if(data.success===false)throw new Error(data.status_message||"ID no encontrado");return data;
  }finally{clearTimeout(timer);}
 })();cacheTMDB.set(key,request);try{return await request;}catch(e){cacheTMDB.delete(key);throw e;}
}
function combinar(data,item){
 if(!data)return {...item};
 const date=data.release_date||data.first_air_date||"";
 return {...item,title:(item.type==="serie"?(data.name||data.original_name):(data.title||data.original_title))||item.title||"Contenido "+item.id,
 poster:rutaImagen(data.poster_path)||item.poster||"",backdrop:rutaImagen(data.backdrop_path,"w1280")||item.backdrop||item.poster||"",
 overview:data.overview||item.overview||"",release_date:date||item.release_date||"",year:date.slice(0,4)||item.year||"",
rating:typeof data.vote_average==="number"?data.vote_average:0
};
}
async function obtenerContenido(item){
 if(item.modo==="serie_manual")return {...item,type:"serie"};
 const modo=item.modo|| (item.type==="serie"?"serie":"iframe_manual");
 try{return {...combinar(await consultarTMDB(item),item),modo};}
 catch(e){console.warn("TMDB ID "+item.id,e);return {...item,modo,title:item.title||((item.type==="serie"?"Serie ":"Película ")+item.id),poster:item.poster||"",backdrop:item.backdrop||item.poster||"",overview:item.overview||""};}
}

async function cargarBanners(){
  $("heroes").innerHTML = "";

  const candidatos = [];
  const mostrados = new Set();

  // 1. Agregar los banners originales.
  for(const id of banners){
    const base = contenidoRotado.find(
      x => String(x.id) === String(id)
    );

    if(!base) continue;

    const clave = claveUnica(normalizarItem(base));

    if(mostrados.has(clave)) continue;

    mostrados.add(clave);
    candidatos.push(base);
  }

  // 2. Agregar los destacados del administrador.
  const destacados = (contenidoAdicional || []).filter(
    x => x.destacado === true
  );

  for(const base of destacados){
    const normalizado = normalizarItem(base);
    if (!normalizado) continue;
    const clave = claveUnica(normalizado);

    if(mostrados.has(clave)) continue;

    mostrados.add(clave);
    candidatos.push(base);
  }

  // 3. MEZCLAR originales y nuevos en una sola lista.
  const bannersMezclados = mezclarContenido(candidatos);

  // 4. Preparar y mostrar todos los banners.
  const preparados = await Promise.all(
    bannersMezclados.map(item => obtenerContenido(item))
  );

  preparados.forEach(item => crearBanner(item));
}

async function actualizar(){

 const token=++numeroCarga;

 encontrados=[];
 indiceCarga=0;
 cargandoMas=false;

 if(observadorCatalogo){
  observadorCatalogo.disconnect();
 }

 $("catalogo").innerHTML="";
 $("bar").style.width="0%";
 $("count").textContent="0 títulos";
 $("status").textContent="Preparando catálogo...";
 $("empty").classList.add("hidden");

 listaActual=contenidoRotado.filter(x=>
  seccion==="movie"
   ? x.type==="movie"
   : x.type==="serie"
 );

 $("catalogHeading").textContent=
  seccion==="movie"?"Películas":"Series";

 if(!listaActual.length){
  $("status").textContent="No hay contenido disponible.";
  $("empty").classList.remove("hidden");
  return;
 }

 // DETECTAR CUANDO EL USUARIO LLEGA AL FINAL
 observadorCatalogo=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){
   cargarMas(token);
  }
 },{
  root:null,
  rootMargin:"500px",
  threshold:0
 });

 observadorCatalogo.observe($("loadSentinel"));

 // PRIMERA CARGA: 9 ELEMENTOS
 await cargarMas(token);
}


// CARGAR 9 ELEMENTOS POR TANDA
async function cargarMas(token=numeroCarga){

 if(cargandoMas || token!==numeroCarga) return;

 if(indiceCarga>=listaActual.length){
  $("status").textContent="Catálogo completo.";
  $("bar").style.width="100%";
  return;
 }

 cargandoMas=true;

 const lote=listaActual.slice(indiceCarga,indiceCarga+9);
 indiceCarga+=lote.length;

 $("status").textContent=
  "Cargando "+lote.length+" títulos...";

 try{

  // CONSULTAR LOS 9 ELEMENTOS EN PARALELO
  const resultados=await Promise.all(
   lote.map(item=>obtenerContenido(item))
  );

  if(token!==numeroCarga) return;

  encontrados.push(...resultados);

  // AGREGAR SOLAMENTE LAS NUEVAS TARJETAS
  resultados.forEach(item=>{
   if(
    !busqueda ||
    (item.title||"").toLowerCase().includes(busqueda)
   ){
    agregarTarjeta(item);
   }
  });

  $("count").textContent=
   encontrados.length+" de "+listaActual.length+" títulos";

  $("bar").style.width=
   (encontrados.length/listaActual.length*100)+"%";

  $("empty").classList.toggle(
   "hidden",
   $("catalogo").children.length!==0
  );

  if(indiceCarga>=listaActual.length){

   $("status").textContent=
    encontrados.length+" títulos cargados. Catálogo completo.";

  }else{

   $("status").textContent=
    "Mostrando "+encontrados.length+
    " de "+listaActual.length+
    " · Deslizá para cargar más.";

  }

 }catch(error){

  console.error("Error cargando catálogo:",error);

  if(token===numeroCarga){
   $("status").textContent="Error al cargar. Deslizá para intentar continuar.";
   indiceCarga=Math.max(0,indiceCarga-lote.length);
  }

 }finally{

  if(token===numeroCarga){
   cargandoMas=false;

   // VOLVER A OBSERVAR PARA SEGUIR CARGANDO
   if(observadorCatalogo &&
      indiceCarga<listaActual.length){

    observadorCatalogo.unobserve($("loadSentinel"));
    observadorCatalogo.observe($("loadSentinel"));
   }
  }
 }
}


// CREAR UNA TARJETA INDIVIDUAL
function agregarTarjeta(item){

 const card=document.createElement("div");
 card.className="card";

 const img=document.createElement("img");
 img.className="poster";
 img.loading="lazy";
 img.decoding="async";
 img.src=imagen(item.poster);
 img.onerror=()=>img.src=imagenFallback();

 const title=document.createElement("div");
 title.className="card-title";
 title.textContent=item.title;

 const type=document.createElement("div");
 type.className="card-type";
 type.textContent=item.type==="movie"?"PELÍCULA":"SERIE";

 card.append(img,title,type);

 card.onclick=()=>abrirDetalles(item);

 $("catalogo").append(card);
}


// VOLVER A DIBUJAR LOS ELEMENTOS YA CARGADOS
function renderizar(){

 const list=encontrados.filter(x=>
  (x.title||"").toLowerCase().includes(busqueda)
 );

 $("catalogo").innerHTML="";

 list.forEach(agregarTarjeta);

 $("count").textContent=busqueda
  ? list.length+" resultados visibles"
  : encontrados.length+" de "+listaActual.length+" títulos";

 $("empty").classList.toggle(
  "hidden",
  list.length!==0
 );
}

function crearBanner(item){
 const b=document.createElement("div");
 b.className="hero-card";

 const img=document.createElement("img");
 img.src=imagen(item.backdrop||item.poster);
 img.onerror=()=>img.src=imagenFallback();

 const info=document.createElement("div");
 info.className="hero-info";

 const tag=document.createElement("small");
 tag.textContent="L!N ORIGINAL · "+(item.type==="movie"?"PELÍCULA":"SERIE");

 const title=document.createElement("h2");
 title.textContent=item.title;

 const btn=document.createElement("button");
 btn.className="play-btn";
 btn.textContent="▶ VER AHORA";

 btn.onclick=e=>{
  e.stopPropagation();
  abrirDetalles(item);
 };

 info.append(tag,title,btn);
 b.append(img,info);

 // PUNTUACIÓN ORIGINAL DE TMDB
 if(typeof item.rating==="number" && item.rating>0){
  const rating=document.createElement("div");
  rating.className="hero-rating";
  rating.textContent="⭐ "+item.rating.toFixed(1);
  b.append(rating);
 }

 b.onclick=()=>abrirDetalles(item);
 $("heroes").append(b);
}

function cambiarSeccion(t){seccion=t;busqueda="";$("search").value="";cerrarBusqueda();$("menu").classList.add("hidden");actualizar();}
function toggleSearch(){$("searchArea").classList.toggle("show");if($("searchArea").classList.contains("show"))$("search").focus();else cerrarBusqueda();}
function toggleMenu(){$("menu").classList.toggle("hidden");}
function cerrarBusqueda(){$("panelBusqueda").classList.remove("activo");$("resultadosBusqueda").innerHTML="";}
function crearResultado(item){
 const row=document.createElement("div");row.className="resultado-busqueda";const img=document.createElement("img");img.src=imagen(item.poster);img.onerror=()=>img.src=imagenFallback();
 const info=document.createElement("div");info.className="resultado-info";const name=document.createElement("strong");name.textContent=item.title;const type=document.createElement("small");type.textContent=item.type==="movie"?"PELÍCULA":"SERIE";info.append(name,type);row.append(img,info);row.onclick=()=>{cerrarBusqueda();$("searchArea").classList.remove("show");abrirDetalles(item);};return row;
}
async function buscarEnCatalogo(){
 const q=$("search").value.toLowerCase().trim(),panel=$("panelBusqueda"),out=$("resultadosBusqueda"),seq=++numeroBusqueda;out.innerHTML="";
 if(!q){cerrarBusqueda();return;}panel.classList.add("activo");
 const matches=contenidoRotado.filter(x=>(x.title||"").toLowerCase().includes(q));if(!matches.length){out.innerHTML='<div class="sin-resultados">No se encontraron películas ni series.</div>';return;}
 out.innerHTML='<div class="sin-resultados">Buscando...</div>';const ready=await Promise.all(matches.map(obtenerContenido));if(seq!==numeroBusqueda)return;out.innerHTML="";
 ready.filter(x=>(x.title||"").toLowerCase().includes(q)).forEach(x=>out.append(crearResultado(x)));
}
function filtrar(){busqueda=$("search").value.toLowerCase().trim();renderizar();buscarEnCatalogo();}
function abrirDetalles(item){

 actual=item;

 $("details").style.display="block";

 $("detailTitle").textContent=item.title||"Sin título";

 $("detailTag").textContent=
  item.type==="movie"?"PELÍCULA":"SERIE";

 $("detailImage").src=imagen(item.backdrop||item.poster);

 $("detailPoster").src=imagen(item.poster||item.backdrop);

 $("detailDesc").textContent=
  item.overview||"Disfruta de este contenido en L!N MOVIES.";

 $("detailInfo").textContent=
  (item.type==="movie"?"Película":"Serie")+
  (item.year?" · "+item.year:"")+
  " · Información de TMDB";

 $("detailPlay").textContent=
  item.type==="serie"?"▶ VER SERIE":"▶ REPRODUCIR";

 // MOSTRAR TRANSMITIR SOLAMENTE EN PELÍCULAS
 $("detailCast").style.display=
  item.type==="movie"?"inline-flex":"none";

 $("details").scrollTop=0;
}
function cerrarDetalles(){if(playerAbierto)return;$("details").style.display="none";actual=null;}
function abrirPlayer(){playerAbierto=true;$("details").style.display="none";$("player").style.display="flex";$("btnVolverPlayer").classList.add("visible");}

async function obtenerUrlReproduccion(item) {
  if (!item || item.type !== "movie") {
    throw new Error("No hay una película seleccionada.");
  }

  const modo = item.modo || item.mode || "";

  // 1. PRIORIDAD: UTILIZAR LA URL ORIGINAL GUARDADA
  if (item.url && urlValida(item.url)) {
    return item.url;
  }

  // 2. SI NO HAY URL, BUSCAR POR videoId EN EL ADMINISTRADOR
  if (modo === "mp4_manual" && item.videoId) {

    const respuesta = await fetch(
      API_BASE + "/api/play/" + encodeURIComponent(item.videoId),
      { cache: "no-store" }
    );

    if (!respuesta.ok) {
      throw new Error(
        "El administrador no pudo preparar el video. Error " +
        respuesta.status
      );
    }

    const datos = await respuesta.json();

    if (!datos.ok || !datos.url || !urlValida(datos.url)) {
      throw new Error("El administrador no devolvió una URL válida.");
    }

    return datos.url;
  }

  throw new Error("Este contenido no tiene una URL de reproducción válida.");
}

async function reproducirActual() {

  if (!actual) return;

  // =================================
  // SERIES MP4: REPRODUCTOR DE SERIES
  // =================================

  if (
    actual.type === "serie" &&
    ["serie_mp4", "serie_manual_mp4"].includes(actual.modo)
  ) {

    const temporadas = actual.temporadas;

    if (!Array.isArray(temporadas) || !temporadas.length) {
      alert("Esta serie todavía no tiene temporadas guardadas.");
      return;
    }

    const hayCapitulos = temporadas.some(t =>
      Array.isArray(t.capitulos) &&
      t.capitulos.some(c =>
        typeof c === "string"
          ? c.trim()
          : !!(c.url || c.enlace)
      )
    );

    if (!hayCapitulos) {
      alert("Esta serie todavía no tiene capítulos configurados.");
      return;
    }

    try {
      localStorage.setItem("LIN_SERIE_ACTUAL", JSON.stringify({
        title: actual.title || actual.nombre || "Serie",
        temporadas: temporadas
      }));
    } catch (error) {
      alert("No se pudieron preparar los datos de la serie.");
      console.error(error);
      return;
    }

    abrirPlayer();

    $("frame").classList.remove("hidden");

    const PLAYER_SERIES =
      "https://lincarter208-beep.github.io/Reproductor/series-player.html";

    $("frame").src = PLAYER_SERIES;

    return;
  }

  // =================================
  // SERIES APPCREATOR24
  // =================================

  if (actual.type === "serie") {

    const cmd = actual.command || "";

    if (!/^go:s\d+$/i.test(cmd)) {
      alert("Agrega el comando de AppCreator24, por ejemplo go:s1.");
      return;
    }

    location.href = cmd;
    return;
  }

  // =================================
  // PELÍCULAS
  // =================================

  if (actual.type !== "movie") return;

  try {

    const url = await obtenerUrlReproduccion(actual);

    if (!urlValida(url)) {
      alert("No se encontró un enlace válido para reproducir.");
      return;
    }

    abrirPlayer();

    $("frame").classList.remove("hidden");

    // PELÍCULAS MP4: PLAYER 3.0

    if ((actual.modo || actual.mode) === "mp4_manual") {

      const PLAYER_URL =
        "https://lincarter208-beep.github.io/Reproductor/player-lin-movies.html";
      $("frame").src =
        PLAYER_URL +
        "?src=" + encodeURIComponent(url) +
        "&type=mp4";

      return;
    }

    // PELÍCULAS IFRAME

    $("frame").src = url;

  } catch (error) {

    console.error("Error al reproducir:", error);

    alert("No se pudo preparar el video: " + error.message);

  }
}


// =================================
// CERRAR REPRODUCTOR
// =================================

function cerrarPlayer(event) {

  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (!playerAbierto) return;

  playerAbierto = false;

  $("player").style.display = "none";

  $("btnVolverPlayer").classList.remove("visible");

  $("frame").src = "about:blank";
  $("frame").classList.add("hidden");

  $("details").style.display = actual ? "block" : "none";
}


// =================================
// BOTÓN VOLVER
// =================================

$("btnVolverPlayer").addEventListener(
  "click",
  cerrarPlayer
);


// =================================
// CERRAR CON ESCAPE
// =================================

document.addEventListener("keydown", e => {

  if (e.key === "Escape" && playerAbierto) {
    cerrarPlayer(e);
  }

});

// =================================
// CARGAR APLICACIÓN
// =================================

window.addEventListener("load", async () => {

  await cargarCatalogoAdicional();

  await Promise.all([
    cargarBanners(),
    actualizar()
  ]);

  cargarTopManual();

});

async function actualizarContenidoCompleto(){
  const btn = $("btnActualizarContenido");

  btn.disabled = true;
  btn.textContent = "ACTUALIZANDO...";

  try {
    await cargarCatalogoAdicional();

    await Promise.all([
      cargarBanners(),
      actualizar(),
      cargarTopManual()
    ]);

    btn.textContent = "✓ CONTENIDO ACTUALIZADO";

  } catch(error) {
    console.error(error);
    btn.textContent = "ERROR AL ACTUALIZAR";
  }

  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = "↻ ACTUALIZAR CONTENIDO";
  }, 2500);
}

$("btnActualizarContenido").addEventListener(
  "click",
  actualizarContenidoCompleto
);


async function transmitirWebVideoCaster() {

  if (!actual || actual.type !== "movie") {
    alert("No hay una película seleccionada.");
    return;
  }

  try {
    const url = await obtenerUrlReproduccion(actual);

    if (!urlValida(url)) {
      alert("No se encontró un enlace válido para transmitir.");
      return;
    }

    const titulo = actual.title || "L!N MOVIES";

    let destino =
      "wvc-x-callback://open?title=" +
      encodeURIComponent(titulo) +
      "&url=" +
      encodeURIComponent(url);

    if (actual.modo === "mp4_manual") {
      destino += "&mime_type=video%2Fmp4";
    }

    window.location.href = destino;

  } catch (error) {
    console.error("Error al transmitir:", error);
    alert("No se pudo preparar la transmisión: " + error.message);
  }
}



// Tus demás funciones...



async function cargarTopManual() {
  const contenedor = document.getElementById("topManual");
  if (!contenedor) return;

  const clave = "lin_top10_semanal_v3";
  const intervalo = 7 * 24 * 60 * 60 * 1000;

  const catalogo = unificarContenido([...contenido, ...contenidoAdicional]);

  const mapa = new Map();

  catalogo.forEach(item => {
    if (
      item &&
      item.type === "movie" &&
      item.id != null &&
      String(item.id) !== "0"
    ) {
      mapa.set(claveUnica(item), item);
    }
  });

  const peliculas = [...mapa.values()];

  if (!peliculas.length) {
    contenedor.innerHTML = "";
    return;
  }

  let guardado = null;

  try {
    guardado = JSON.parse(localStorage.getItem(clave));
  } catch (e) {}

  let seleccion = [];

  if (
    guardado &&
    Array.isArray(guardado.ids) &&
    Date.now() - guardado.fecha < intervalo
  ) {
    seleccion = guardado.ids
      .map(id => peliculas.find(item => claveUnica(item) === String(id)))
      .filter(Boolean);
  }

  if (
    seleccion.length !== Math.min(10, peliculas.length) ||
    !guardado ||
    Date.now() - guardado.fecha >= intervalo
  ) {
    const mezcladas = [...peliculas];

    for (let i = mezcladas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mezcladas[i], mezcladas[j]] = [mezcladas[j], mezcladas[i]];
    }

    seleccion = mezcladas.slice(0, 10);

    try {
      localStorage.setItem(
        clave,
        JSON.stringify({
          fecha: Date.now(),
          ids: seleccion.map(item => claveUnica(item))
        })
      );
    } catch (e) {}
  }

  contenedor.replaceChildren();

  const resultados = await Promise.all(
  seleccion.map(async item => {
    try {
      const datos = await obtenerContenido(item);

      const ficha = {
        ...item,
        ...(datos || {})
      };

      return {
        item: ficha,
        poster: ficha.poster || item.poster
      };
    } catch (e) {
      return {
        item,
        poster: item.poster
      };
    }
  })
);

  resultados.forEach(({ item, poster }, index) => {
    const tarjeta = document.createElement("div");
    tarjeta.className = "topItem";

    const img = document.createElement("img");
    img.src = poster ? imagen(poster) : imagenFallback();
    img.alt = item.title || "Película";
    img.loading = "lazy";

    img.onerror = () => {
      img.onerror = null;
      img.src = imagenFallback();
    };

    const numero = document.createElement("span");
    numero.className = "topNumber";
    numero.textContent = index + 1;

    tarjeta.appendChild(img);
    tarjeta.appendChild(numero);

    tarjeta.addEventListener("click", () => {
      abrirDetalles(item);
    });

    contenedor.appendChild(tarjeta);
  });
}
