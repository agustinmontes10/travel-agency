MT TURISMO

# REQUERIMIENTOS PARA EL DESARROLLO DE UN ASISTENTE DE COTIZACIONES

Documento funcional para Nexia

Proyecto: desarrollo de un asistente virtual interno para MT Turismo,
capaz de ingresar a OLA Mayorista, realizar búsquedas de servicios
turísticos, comparar alternativas y preparar cotizaciones netas para
revisión de la agente de viajes.

## 1. OBJETIVO GENERAL

Desarrollar un bot/asistente de cotizaciones que pueda operar dentro de
la cuenta de OLA Mayorista de MT Turismo, navegando por la plataforma de
manera automatizada, como lo haría una persona. Debe buscar, consultar,
comparar y organizar información real de vuelos, alojamientos y
traslados, de acuerdo con las instrucciones escritas por la agente.

El objetivo es reducir el tiempo dedicado a las búsquedas manuales y
facilitar la preparación de propuestas de viaje. El bot será una
herramienta interna de trabajo: no tendrá que vender directamente al
pasajero ni confirmar servicios.

## 2. ACCESO A OLA MAYORISTA

-   La plataforma principal será OLA Mayorista.
-   El bot deberá poder ingresar utilizando las credenciales de la
    cuenta de MT Turismo, almacenadas de forma segura.
-   Deberá navegar por las secciones disponibles para buscar vuelos,
    hoteles y traslados.
-   La automatización deberá contemplar los pasos de autenticación,
    posibles sesiones vencidas, errores de carga y cambios en la
    interfaz.
-   Se deberá verificar la viabilidad técnica y las condiciones de uso
    de OLA para este tipo de automatización.
-   Las credenciales no deberán quedar expuestas en conversaciones,
    registros visibles ni documentos de resultados. \## 3. INTERACCIÓN Y
    FORMA DE USO

La agente debe poder escribir pedidos en lenguaje natural, sin tener que
completar formularios rígidos para cada búsqueda. El bot deberá
interpretar los datos proporcionados, identificar si falta información
indispensable y preguntar únicamente por el dato necesario para
continuar.

Ejemplo de pedido:

"Buscame el vuelo más económico a Río de Janeiro para marzo de 2027, por
7 noches, desde Buenos Aires, para 2 adultos, directo y con mochila y
carry on".

La interfaz podrá ser una página web privada o WhatsApp, según la
alternativa técnica que Nexia recomiende. Deberá permitir mantener el
contexto de una misma cotización y continuar la conversación sin volver
a ingresar todos los datos.

## 4. BÚSQUEDA Y COMPARACIÓN DE VUELOS

### 4.1. Datos que debe poder recibir

-   Destino y aeropuerto o ciudad de llegada.

-   Aeropuerto o ciudad de salida, indicado por la agente. Buenos Aires
    será frecuente, pero no debe asumirse como origen obligatorio.

-   Mes completo, quincena, rango de fechas o fechas exactas.

-   Cantidad de noches deseada.

-   Cantidad y composición de pasajeros: adultos, menores y edades de
    los menores.

-   Preferencia de equipaje: mochila/artículo personal, mochila + carry
    on, o mochila + carry on + valija despachada.

-   Preferencia de vuelo: directo, con una escala, con dos escalas o sin
    preferencia.

-   Cantidad de alternativas que desea recibir: normalmente 2 o 3
    opciones. \### 4.2. Búsqueda flexible de fechas

-   Si se indica un mes completo, deberá revisar las combinaciones de
    ida y vuelta posibles dentro de ese mes, respetando la cantidad de
    noches solicitada.

-   Si se indica una quincena ---por ejemplo, segunda quincena de
    febrero--- deberá limitar la búsqueda a ese período.

-   Si se indican fechas exactas, deberá respetarlas.

-   Deberá comparar distintas fechas de salida y regreso para
    identificar las combinaciones más económicas que cumplan las
    condiciones.

-   Cuando sea técnicamente posible, deberá comparar también estadías
    cercanas: una o dos noches más o menos que las solicitadas.

-   Deberá destacar si agregar una noche (o más) representa una
    diferencia pequeña o si el precio resulta igual o incluso más
    conveniente.

-   La comparación debe contemplar el precio real de los vuelos y no
    asumir que una estadía más larga siempre implica un costo aéreo
    mayor. \### 4.3. Escalas, equipaje y criterios

El bot deberá respetar la preferencia indicada. Si se solicita vuelo
directo, no deberá mezclarlo con opciones con escalas. Si no se
especifica, podrá comparar vuelos directos y con escalas, identificando
el ahorro y la duración de cada alternativa.

El equipaje incluido deberá verificarse para cada tarifa. Si la opción
más económica no incluye el equipaje solicitado, deberá indicarlo
claramente y, cuando OLA lo permita, informar el costo de agregarlo. No
deberá presentar una tarifa sin el equipaje requerido como si cumpliera
la condición.

### 4.4. Información que debe mostrar por alternativa

-   Fechas de ida y vuelta y cantidad de noches.
-   Aerolínea y, si está disponible, número de vuelo.
-   Aeropuertos de salida y llegada.
-   Horarios de salida y llegada.
-   Cantidad, duración y aeropuertos de las escalas.
-   Equipaje incluido en cada tramo o tarifa.
-   Condiciones relevantes de la tarifa, si OLA las informa.
-   Precio neto por persona y precio neto total para todos los
    pasajeros.
-   Moneda original de la tarifa y equivalente en USD, si corresponde,
    con tipo de cambio y criterio claramente identificados.
-   Enlace directo al resultado en OLA o referencia/código que permita
    localizar la búsqueda. \### 4.5. Presentación y aprobación

El bot deberá presentar como máximo 3 alternativas (normalmente 2 o 3)
entre las más económicas que cumplan los criterios solicitados,
ordenadas de menor a mayor precio. También podrá señalar cuál considera
la mejor relación entre precio, duración y condiciones, explicando el
motivo.

IMPORTANTE: después de mostrar los vuelos, deberá detenerse y esperar
que la agente elija una opción y dé su aprobación. Recién entonces podrá
avanzar a la búsqueda de hoteles. No debe elegir un vuelo por su cuenta
ni comenzar automáticamente la búsqueda hotelera antes de recibir el OK.

## 5. BÚSQUEDA DE HOTELES Y ALOJAMIENTOS

Una vez aprobado el vuelo, el bot deberá reutilizar las fechas, destino
y cantidad de pasajeros de esa opción. La agente podrá indicar sus
preferencias de alojamiento en lenguaje natural.

### 5.1. Preferencias que debe interpretar

-   Ubicación: cerca de la playa, cerca del centro, zona comercial, zona
    tranquila u otra referencia indicada.
-   Régimen de comidas: solo alojamiento, desayuno, media pensión,
    pensión completa o all inclusive.
-   Presupuesto: económico, intermedio, superior o un rango de precio
    indicado.
-   Calidad y estilo: sencillo, lindo, cómodo, buenas instalaciones,
    buena relación precio-calidad, etc.
-   Valoraciones y opiniones de huéspedes, siempre que esa información
    esté disponible en OLA u otra fuente autorizada.
-   Tipo de alojamiento: hotel, departamento o apart hotel.
-   Categoría: podrá comparar alojamientos de distintas categorías, por
    ejemplo 3, 4 y 5 estrellas. \### 5.2. Ocupación y habitaciones

La agente deberá poder especificar la distribución de pasajeros por
habitación, ya que afecta la tarifa y la disponibilidad. Ejemplos: una
habitación doble, dos habitaciones dobles, una habitación cuádruple, una
triple, o dos habitaciones con distintas ocupaciones. También deberá
permitir indicar menores y sus edades.

### 5.3. Resultados de hoteles

-   Presentar normalmente 2 o 3 alternativas convenientes, según las
    preferencias indicadas según las preferencias indicadas.
-   Informar nombre, categoría y tipo de alojamiento.
-   Indicar ubicación y distancia aproximada a la playa, centro u otro
    punto de referencia cuando el dato pueda verificarse.
-   Informar régimen de comidas y tipo de habitación.
-   Mostrar valoración y cantidad de opiniones cuando estén disponibles,
    aclarando la fuente.
-   Indicar precio neto total de la estadía y precio neto por persona.
-   Informar políticas o condiciones relevantes disponibles, como
    cancelación o restricciones.
-   Adjuntar enlace directo a OLA o referencia/código para volver a
    localizar el alojamiento. El bot no deberá afirmar que un hotel está
    cerca de la playa, tiene desayuno o posee determinada valoración si
    no puede verificarlo. Deberá distinguir claramente los datos
    confirmados de los que no estén disponibles.

### 5.4. Verificación obligatoria del precio neto en OLA

Para las búsquedas de hoteles, el bot no deberá tomar automáticamente
como precio neto el importe que aparece inicialmente en la ficha
principal o en el listado de alojamientos. Ese importe puede no
corresponder a la tarifa correcta o al régimen de comidas solicitado.

Deberá realizar obligatoriamente el siguiente procedimiento dentro de
OLA para cada hotel que presente:

## 1. Hacer clic en «Ver más tarifas» en la ficha del alojamiento.

## 2. Revisar las tarifas adicionales que se despliegan debajo de la primera opción.

## 3. Identificar y seleccionar la tarifa que corresponda al régimen solicitado por la agente (por ejemplo, desayuno, media pensión o all inclusive). No asumir que la primera tarifa visible es la correcta.

## 4. Ingresar en «Detalle de la tarifa» de la opción seleccionada.

## 5. Localizar el campo «Total a pagar a OLA».

## 6. Registrar ese importe como precio neto del hotel para MT Turismo. Ese es el valor que deberá utilizar para comparar alojamientos y armar la cotización interna.

Regla crítica: el importe «Total a pagar a OLA» dentro del «Detalle de
la tarifa» es la referencia obligatoria para el precio neto. El bot no
deberá utilizar en su lugar el precio inicial de la ficha, el precio de
otra tarifa ni un importe correspondiente a un régimen diferente.

Si no puede abrir «Ver más tarifas», identificar el régimen solicitado o
acceder al «Detalle de la tarifa», deberá informar que no pudo verificar
el precio neto y no presentar el importe inicial como si estuviera
confirmado.

## 6. BÚSQUEDA DE TRASLADOS

El bot deberá poder buscar traslados en OLA para el itinerario aprobado,
desde el aeropuerto al alojamiento y viceversa. La agente podrá
solicitar servicios privados o compartidos, de ida, de vuelta o ida y
vuelta.

-   Deberá considerar aeropuerto, alojamiento, fechas, horarios de
    llegada y salida y cantidad de pasajeros.
-   Deberá informar tipo de traslado, proveedor si figura, condiciones,
    precio neto total y precio neto por persona.
-   Deberá indicar si el servicio es privado o compartido y si contempla
    todos los pasajeros.
-   Deberá proporcionar enlace o referencia de OLA. \## 7. ARMADO DE LA
    COTIZACIÓN COMPLETA

Una vez que la agente haya elegido y aprobado los servicios, el bot
deberá reunirlos en un resumen único. El paquete podrá incluir vuelo,
alojamiento y traslados. La asistencia al viajero no forma parte del
alcance inicial.

Ejemplo de resumen interno:

  Servicio                 Neto por persona   Neto total
  ------------------------ ------------------ ------------
  Aéreo ida y vuelta       USD 450            USD 900
  Hotel -- 7 noches        USD 320            USD 640
  Traslados ida y vuelta   USD 35             USD 70
  TOTAL                    USD 805            USD 1.610

Los importes del ejemplo son ilustrativos. El bot deberá calcular los
valores con los datos reales obtenidos de OLA y aclarar cualquier
diferencia por ocupación, habitación o distribución de pasajeros.

## 8. PRECIOS, MONEDA Y COMISIONES

-   El bot deberá mostrar los precios netos obtenidos de OLA, sin
    agregar automáticamente comisión, margen ni ganancia.
-   Deberá separar el valor neto del aéreo, hotel y traslados.
-   Deberá informar el precio neto por persona y el total del servicio
    para todos los pasajeros.
-   La moneda de presentación preferida es USD.
-   Si OLA muestra una tarifa en otra moneda, deberá informar la moneda
    original. Solo podrá expresar un equivalente en USD si dispone de un
    tipo de cambio identificable y debe indicar cuál utilizó y cuándo.
-   Si la agente lo solicita, podrá calcular una comisión o margen
    porcentual o un importe fijo indicado por ella. Ese cálculo será
    opcional y no modificará el precio neto original. \## 9.
    MODIFICACIÓN DE COTIZACIONES

El bot deberá conservar el contexto de la cotización y permitir
modificar solo los componentes solicitados, manteniendo los demás
servicios aprobados.

-   "Mantené los vuelos y buscame otro hotel más económico".
-   "Dejá el hotel, pero buscame vuelos directos".
-   "Buscame un alojamiento con all inclusive".
-   "Compará este hotel con uno de categoría superior".
-   "¿Cuánto cambia si agregamos dos noches?".
-   "Buscame otra opción de traslado, pero mantené todo lo demás". Si
    una modificación afecta fechas, ocupación o disponibilidad de otros
    servicios, el bot deberá advertirlo y consultar si corresponde
    actualizar esos componentes.

## 10. HISTORIAL Y CONTINUIDAD

-   Guardar las búsquedas y cotizaciones anteriores para poder
    retomarlas.
-   Permitir buscar o identificar una cotización por destino, fecha,
    pasajero o nombre que la agente le asigne, si se implementa esa
    función.
-   Mantener las opciones seleccionadas y aprobadas, diferenciándolas de
    las alternativas descartadas.
-   Permitir continuar una conversación anterior sin volver a cargar
    todos los datos.
-   Mostrar fecha y hora de la consulta para que la agente sepa cuándo
    se obtuvieron las tarifas. \## 11. VERIFICACIÓN DE TARIFAS Y
    DISPONIBILIDAD

Antes de entregar una cotización final o un resumen que vaya a
utilizarse para asesorar al pasajero, el bot deberá volver a consultar
en OLA los servicios seleccionados para verificar precio y
disponibilidad. Si hubo cambios, deberá mostrar el valor anterior y el
actualizado cuando sea posible, e informar claramente la diferencia.

Todas las tarifas deberán presentarse como sujetas a cambios y
disponibilidad hasta que la agente realice la reserva por los canales
habituales. El bot no debe dar por confirmada una tarifa por el solo
hecho de haberla encontrado.

## 12. LÍMITES Y AUTORIZACIONES

El bot tendrá permiso para:

-   Ingresar a OLA y navegar por la plataforma.

-   Realizar búsquedas y consultar tarifas y disponibilidad.

-   Comparar servicios y preparar cotizaciones internas.

-   Guardar el historial y recuperar cotizaciones.

-   Actualizar precios y disponibilidad antes de entregar una cotización
    final. El bot NO tendrá permiso para:

-   Confirmar reservas.

-   Emitir tickets o vouchers.

-   Realizar pagos o ingresar datos de tarjetas.

-   Aceptar condiciones contractuales en nombre de MT Turismo.

-   Modificar o cancelar reservas existentes.

-   Enviar cotizaciones directamente a pasajeros sin revisión y
    autorización de la agente. Cualquier acción que implique reservar,
    emitir, pagar, cancelar o comprometer a MT Turismo deberá quedar
    fuera de la automatización o requerir un desarrollo y una
    autorización expresa futura. En el alcance inicial, el bot solo
    busca y cotiza.

## 13. PRECISIÓN, ERRORES Y TRANSPARENCIA

-   No inventar tarifas, horarios, disponibilidad, equipaje, distancias,
    puntuaciones ni condiciones.
-   Distinguir entre información verificada en OLA y datos que no
    pudieron obtenerse.
-   Si no encuentra resultados que cumplan exactamente el pedido,
    explicar qué condición impidió la búsqueda y ofrecer alternativas
    sin cambiar silenciosamente los requisitos.
-   Si OLA no responde, la sesión caduca o aparece un error, informar el
    problema y no presentar resultados incompletos como si fueran
    definitivos.
-   Registrar la fecha y hora de consulta de cada tarifa.
-   Si existen diferencias entre el precio mostrado inicialmente y el
    precio final de consulta, advertirlo antes de entregar el resultado.
    \## 14. EJEMPLO DE FLUJO COMPLETO

Pedido inicial: La agente solicita el vuelo más económico a Río de
Janeiro durante marzo, por 7 noches, desde Buenos Aires, para 2 adultos,
directo y con mochila + carry on.

Búsqueda de vuelos: El bot ingresa a OLA, revisa las fechas posibles,
compara tarifas y devuelve como máximo 3 alternativas más económicas
(normalmente 2 o 3). Incluye horarios, aerolínea, equipaje, precio neto
por persona y total, y enlaces o referencias.

Comparación de noches: El bot informa si por una diferencia pequeña se
puede viajar 8 o 9 noches, indicando las fechas y los precios
comparados.

Elección: La agente selecciona una alternativa y confirma que avance.

Preferencias hoteleras: La agente solicita un alojamiento cerca de la
playa, con desayuno, económico pero lindo, para 2 adultos en una
habitación doble.

Búsqueda de hoteles: El bot busca en OLA y presenta normalmente 2 o 3
alternativas que mejor se ajustan, con ubicación, régimen, valoración
disponible, precio neto y enlace o referencia.

Elección del hotel: La agente elige un alojamiento y aprueba la opción.

Traslados: La agente solicita traslados privados o compartidos. El bot
busca opciones compatibles con el itinerario.

Resumen y control: El bot reúne los servicios elegidos, muestra netos
por servicio, por persona y totales, y vuelve a verificar precios y
disponibilidad antes de entregar el resumen final.

## 15. ASPECTOS A DEFINIR CON NEXIA

-   Viabilidad y método de automatización de la navegación en OLA,
    incluyendo compatibilidad con sus mecanismos de acceso y condiciones
    de uso.
-   Almacenamiento seguro de credenciales y tratamiento de sesiones,
    contraseñas y datos de pasajeros.
-   Qué ocurre ante CAPTCHA, autenticación de dos factores o bloqueos:
    el sistema deberá solicitar intervención de la agente y no intentar
    eludir controles de seguridad.
-   Cómo se obtendrán y conservarán los enlaces o referencias de cada
    resultado.
-   Cómo se implementarán el historial, la continuidad de conversaciones
    y la identificación de cotizaciones.
-   Qué canal conviene implementar primero: página web privada, WhatsApp
    o ambos.
-   Cómo se manejarán actualizaciones de OLA, cambios de interfaz y
    mantenimiento de la automatización.
-   Qué información podrá consultar el bot dentro de OLA y qué permisos
    mínimos necesita. \## 16. PRIORIDADES PARA UNA PRIMERA VERSIÓN

Para una primera etapa, se considera prioritario implementar el acceso
seguro a OLA, búsqueda flexible de vuelos, comparación de fechas y
noches, aprobación manual de la opción aérea, búsqueda de hoteles según
preferencias y ocupación, presentación de netos en USD,
enlaces/referencias, historial y verificación final de tarifas. La
búsqueda de traslados y las funciones avanzadas de comparación podrán
incorporarse en la misma etapa o en una segunda fase, según complejidad
y presupuesto.

## 17. RESULTADO ESPERADO

Se busca contar con un asistente interno que funcione como apoyo
operativo para la agente de MT Turismo: que reciba instrucciones en
lenguaje natural, realice búsquedas reales dentro de OLA, encuentre y
compare alternativas, detecte oportunidades de ahorro o mejoras en la
estadía, y organice cotizaciones claras y verificables. La agente
conserva siempre el control de las decisiones y de cualquier operación
comercial.
