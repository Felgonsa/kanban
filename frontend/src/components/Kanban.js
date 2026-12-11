// components/Kanban.js
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { FaArrowDown, FaArrowUp, FaEdit, FaTrashAlt } from 'react-icons/fa';
import ListItem from "./ListItem";

function Kanban({ columns, corretores = [], onDragEnd, onItemDeleted, onItemEdited, onEditColumn,
  onDeleteColumn, onItemConcluded, onReorderColumn, onGerarTermo }) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="kanbanBoard">
        {Object.entries(columns).map(([columnId, column]) => (
          <Droppable key={columnId} droppableId={columnId}>
            {(provided, snapshot) => (
              <div
                className={`kanbanColumn${snapshot.isDraggingOver ? ' is-dragging-over' : ''}`}
                ref={provided.innerRef}
                {...provided.droppableProps}
              >
                <div className="column-header">
                  <div className="column-order-actions">
                    <button type="button" onClick={() => onReorderColumn(columnId, 'up')} title="Mover coluna para a esquerda">
                      <FaArrowUp />
                    </button>
                    <button type="button" onClick={() => onReorderColumn(columnId, 'down')} title="Mover coluna para a direita">
                      <FaArrowDown />
                    </button>
                  </div>

                  <h3 title={column.name}>
                    <span className="column-title">{column.name}</span>
                    <span className="column-count">{column.items.length}</span>
                  </h3>

                  <div className="column-actions">
                    <button type="button" onClick={() => onEditColumn(columnId, column.name)} title="Editar nome da coluna">
                      <FaEdit />
                    </button>
                    <button type="button" onClick={() => onDeleteColumn(columnId)} title="Apagar coluna">
                      <FaTrashAlt />
                    </button>
                  </div>
                </div>

                {column.items.length === 0 && (
                  <p className="column-empty">Nenhum veículo</p>
                )}

                {column.items.map((item, index) => (
                  <Draggable key={item.id.toString()} draggableId={item.id.toString()} index={index}>
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                      >
                        <ListItem
                          item={item}
                          onItemDeleted={onItemDeleted}
                          onItemEdited={onItemEdited}
                          onItemConcluded={onItemConcluded}
                          onGerarTermo={onGerarTermo}
                          columns={columns}
                          corretores={corretores}
                        />
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
}

export default Kanban;
