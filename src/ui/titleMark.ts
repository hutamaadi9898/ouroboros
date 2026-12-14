const glyphs:Record<string,string> = {
  O:'M2 0H9V1H10V2H11V13H10V14H9V15H2V14H1V13H0V2H1V1H2Z M4 3H7V4H8V11H7V12H4V11H3V4H4Z',
  U:'M0 0H4V2H3V11H4V12H7V11H8V2H7V0H11V13H10V14H9V15H2V14H1V13H0Z',
  R:'M0 0H9V1H10V2H11V7H10V8H9V9H8V10H9V11H10V13H11V15H7V13H6V11H5V9H3V13H4V15H0Z M3 3H7V4H8V6H7V7H3Z',
  B:'M0 0H9V1H10V2H11V6H10V7H9V8H10V9H11V13H10V14H9V15H0V13H1V2H0Z M4 3H7V4H8V5H7V6H4Z M4 9H7V10H8V11H7V12H4Z',
  S:'M2 0H11V4H9V3H4V4H3V5H4V6H8V7H10V8H11V13H10V14H9V15H0V11H2V12H7V11H8V10H7V9H3V8H1V7H0V2H1V1H2Z'
};

export function printMark(element:HTMLElement) {
  const offsets=[3,2,1,0,0,0,1,2,3];
  const letters=[...'OUROBOROS'].map((letter,i)=>
    '<path transform="translate('+(4+i*13)+' '+(2+offsets[i])+')" d="'+glyphs[letter]+'"/>'
  ).join('');
  element.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 123 26" shape-rendering="crispEdges" aria-hidden="true" focusable="false">'+
    '<defs><g id="letters" fill-rule="evenodd">'+letters+'</g></defs>'+
    '<use href="#letters" y="3" stroke="#1b1624" stroke-width="4" fill="#1b1624"/>'+
    '<use href="#letters" y="2" stroke="#9f4734" stroke-width="2" fill="#9f4734"/>'+
    '<use href="#letters" stroke="#281a2b" stroke-width="3" fill="#281a2b"/>'+
    '<use href="#letters" y="1" fill="#c3793f"/>'+
    '<use href="#letters" fill="#ffe7a6"/>'+
    '<path fill="#fff9d6" d="M6 5h5v1H6zM17 4h3v1h-3zM30 3h6v1h-6zM45 2h5v1h-5zM56 2h8v1h-8zM71 2h4v1h-4zM82 3h6v1h-6zM97 4h4v1h-4zM110 5h6v1h-6z"/>'+
    '</svg>';
}
