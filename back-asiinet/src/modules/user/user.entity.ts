import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  JoinColumn,
  ManyToOne,
  RelationId,
} from "typeorm";
import { Cuadrilla } from "../cuadrilla/cuadrilla.entity.js";


@Entity("usuarios")
export class User {
  @PrimaryGeneratedColumn()
  id!: number;


  @Column({ type: "varchar", nullable: true, default: "Usuario" })
  nombre!: string;


  @Column({ type: "varchar", unique: true })
  email!: string;


  @Column({type: "varchar"})
  passwordHash!: string;


  @Column({ type: "varchar", default: "user" })
  role!: string;


  @Column({ type: "date", nullable: true })
  fechaNacimiento!: Date | null;


  @Column({ type: "varchar", nullable: true })
  domicilio!: string | null;

  @Column({ type: "varchar", nullable: true })
  telefono!: string | null;


  @Column({ type: "longtext", nullable: true })
  fotoPerfil!: string | null;

  @ManyToOne(() => Cuadrilla, (cuadrilla) => cuadrilla.empleados, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "cuadrillaId" })
  cuadrilla?: Cuadrilla | null;

  @RelationId((user: User) => user.cuadrilla)
  cuadrillaId?: number | null;

  @CreateDateColumn()
  creadoEn!: Date;
}
