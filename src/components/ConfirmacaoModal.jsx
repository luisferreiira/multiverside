import { useEffect } from "react";
import "./ConfirmacaoModal.css";

function ConfirmacaoModal({ titulo, descricao, confirmarTexto, perigosa = false, onConfirmar, onCancelar }) {
  useEffect(() => {
    function tratarEscape(evento) {
      if (evento.key === "Escape") onCancelar();
    }
    window.addEventListener("keydown", tratarEscape);
    return () => window.removeEventListener("keydown", tratarEscape);
  }, [onCancelar]);

  return (
    <div
      className="modal-confirmacao-overlay"
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onCancelar();
      }}
    >
      <section className={`modal-confirmacao${perigosa ? " modal-confirmacao-perigosa" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-confirmacao-titulo" aria-describedby="modal-confirmacao-descricao">
        <span className="modal-confirmacao-icone" aria-hidden="true">
          <i className={`fa-solid ${perigosa ? "fa-triangle-exclamation" : "fa-pen-to-square"}`} />
        </span>
        <h2 id="modal-confirmacao-titulo">{titulo}</h2>
        <p id="modal-confirmacao-descricao">{descricao}</p>
        <div className="modal-confirmacao-acoes">
          <button type="button" className="botao-secundario" autoFocus onClick={onCancelar}>Cancelar</button>
          <button type="button" className={perigosa ? "botao-perigo" : ""} onClick={onConfirmar}>{confirmarTexto}</button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmacaoModal;
