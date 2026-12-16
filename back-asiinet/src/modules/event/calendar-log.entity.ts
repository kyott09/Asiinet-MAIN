import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export type CalendarLogAction = "CREACION" | "EDICION" | "ELIMINACION";

@Entity("calendar_logs")
export class CalendarLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 20 })
  accion!: CalendarLogAction;

  @Column({ type: "varchar", length: 120 })
  eventoTitulo!: string;

  @Column({ type: "date" })
  fechaEvento!: string;

  @Column({ type: "varchar", length: 10, nullable: true })
  horarioEvento!: string | null;

  @Column({ type: "text", nullable: true })
  detalles!: string | null;

  @Column({ type: "int" })
  usuarioId!: number;

  @Column({ type: "varchar", length: 255 })
  usuarioNombre!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
